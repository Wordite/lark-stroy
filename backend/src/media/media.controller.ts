import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseInterceptors,
  UploadedFile,
  NotFoundException,
  BadRequestException,
  ParseFilePipe,
  MaxFileSizeValidator,
  Request,
  UseGuards,
  ServiceUnavailableException,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { Throttle, SkipThrottle } from '@nestjs/throttler'
import { CustomThrottlerGuard } from '../utils/guards/custom-throttler.guard'
import { MediaService } from './media.service'
import { Session } from '../utils/decorators'
import { RequirePermission } from '../utils/decorators/permission.decorator'

const MAX_FILE_SIZE = 5 * 1024 * 1024
const ADMIN_DAILY_LIMIT = 50
const MAX_CONCURRENT_UPLOADS = 5 // Max concurrent upload processing

// Simple in-memory semaphore for concurrency control
class UploadSemaphore {
  private current = 0
  private readonly max: number
  private queue: Array<() => void> = []

  constructor(max: number) {
    this.max = max
  }

  async acquire(): Promise<boolean> {
    if (this.current >= this.max) {
      // Wait up to 10 seconds for a slot
      return new Promise((resolve) => {
        const timeout = setTimeout(() => {
          const idx = this.queue.indexOf(release)
          if (idx > -1) this.queue.splice(idx, 1)
          resolve(false)
        }, 10000)

        const release = () => {
          clearTimeout(timeout)
          this.current++
          resolve(true)
        }
        this.queue.push(release)
      })
    }
    this.current++
    return true
  }

  release(): void {
    this.current--
    if (this.queue.length > 0) {
      const next = this.queue.shift()
      next?.()
    }
  }

  get currentCount(): number {
    return this.current
  }
}

const uploadSemaphore = new UploadSemaphore(MAX_CONCURRENT_UPLOADS)

@Controller('api/media')
@UseGuards(CustomThrottlerGuard)
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @RequirePermission('media.upload')
  @Throttle({ medium: { limit: 15, ttl: 10000 } })
  @UseInterceptors(FileInterceptor('file', {
    limits: {
      fileSize: MAX_FILE_SIZE,
      files: 5,
    },
  }))
  async upload(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({
            maxSize: MAX_FILE_SIZE,
            message: 'Файл слишком большой. Максимальный размер: 5 МБ',
          }),
        ],
      }),
    )
    file: Express.Multer.File,
    @Session() session: any,
  ) {
    const userId = session?.user?.id

    // Check admin daily limit
    if (userId) {
      const canUpload = await this.mediaService.checkDailyLimit(userId, ADMIN_DAILY_LIMIT)
      if (!canUpload) {
        throw new BadRequestException(`Превышен лимит загрузки изображений (${ADMIN_DAILY_LIMIT} в сутки)`)
      }
    }

    // Acquire semaphore slot
    const acquired = await uploadSemaphore.acquire()
    if (!acquired) {
      throw new ServiceUnavailableException(
        'Сервер перегружен. Пожалуйста, попробуйте позже.',
      )
    }

    try {
      const media = await this.mediaService.upload(file, userId)
      return {
        id: media.id,
        url: media.url,
        filename: media.filename,
        originalName: media.originalName,
        mimeType: media.mimeType,
        size: media.size,
      }
    } finally {
      uploadSemaphore.release()
    }
  }

  @Get()
  @SkipThrottle()
  @RequirePermission('media.view')
  async findAll() {
    return this.mediaService.findAll()
  }

  @Get('summary')
  @SkipThrottle()
  @RequirePermission('media.view')
  async summary() {
    return this.mediaService.summary()
  }

  @Delete('orphans')
  @RequirePermission('media.delete')
  async deleteOrphans() {
    return this.mediaService.deleteOrphans()
  }

  @Get(':id')
  @SkipThrottle()
  @RequirePermission('media.view')
  async findOne(@Param('id') id: string) {
    const media = await this.mediaService.findById(id)
    if (!media) {
      throw new NotFoundException('Медиа не найдено')
    }
    return media
  }

  @Delete(':id')
  @Throttle({ medium: { limit: 10, ttl: 10000 } })
  @RequirePermission('media.delete')
  async delete(@Param('id') id: string) {
    await this.mediaService.delete(id)
    return { success: true }
  }
}
