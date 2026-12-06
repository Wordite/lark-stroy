import { Injectable, BadRequestException, Logger } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'
import { PrismaService } from '../prisma/prisma.service'
import { mediaConfig } from './media.config'
import * as path from 'path'
import * as fs from 'fs/promises'
import { existsSync, mkdirSync } from 'fs'
import { randomUUID } from 'crypto'

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name)
  private readonly uploadPath: string

  constructor(private prisma: PrismaService) {
    this.uploadPath = path.resolve(process.cwd(), mediaConfig.uploadDir)
    if (!existsSync(this.uploadPath)) {
      mkdirSync(this.uploadPath, { recursive: true })
    }
  }

  async upload(
    file: Express.Multer.File,
    uploadedById?: string,
    _isPending?: boolean, // Reserved for future use
  ) {
    this.validateFile(file)

    const id = randomUUID()
    // Keep original extension - no compression to save CPU
    let ext = path.extname(file.originalname).toLowerCase()

    // Normalize extension based on mimetype if extension is missing
    if (!ext || ext === '.') {
      const mimeToExt: Record<string, string> = {
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/gif': '.gif',
        'image/webp': '.webp',
        'image/svg+xml': '.svg',
      }
      ext = mimeToExt[file.mimetype] || '.png'
    }

    const filename = `${id}${ext}`
    const filePath = path.join(this.uploadPath, filename)

    // Save original file without processing (saves CPU)
    await fs.writeFile(filePath, file.buffer)

    const baseUrl = process.env.UPLOAD_BASE_URL || mediaConfig.baseUrl
    const media = await this.prisma.media.create({
      data: {
        id,
        filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.buffer.length,
        path: filePath,
        url: `${baseUrl}/${filename}`,
        uploadedById,
      },
    })

    return media
  }

  async delete(id: string) {
    const media = await this.prisma.media.findUnique({ where: { id } })
    if (!media) return

    try {
      await fs.unlink(media.path)
    } catch (error) {
      this.logger.warn(`Failed to delete file: ${media.path}`)
    }

    await this.prisma.media.delete({ where: { id } })
  }

  async findById(id: string) {
    return this.prisma.media.findUnique({ where: { id } })
  }

  async findAll() {
    const items = await this.prisma.media.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            projectImages: true,
            newsImages: true,
            serviceImages: true,
            projectPreviousImages: true,
            activityPoints: true,
          },
        },
        uploadedBy: { select: { id: true, name: true, email: true } },
      },
    })

    // Markdown content references: pull all texts that may embed media URLs
    // and count occurrences of each media's URL/filename.
    const [news, projects, pages, settings] = await Promise.all([
      this.prisma.news.findMany({ select: { content: true, excerpt: true } }),
      this.prisma.project.findMany({ select: { description: true, shortDescription: true } }),
      this.prisma.page.findMany({ select: { content: true } }),
      this.prisma.siteSettings.findMany({ select: { value: true } }),
    ])
    const haystacks: string[] = []
    for (const n of news) {
      if (n.content) haystacks.push(n.content)
      if (n.excerpt) haystacks.push(n.excerpt)
    }
    for (const p of projects) {
      if (p.description) haystacks.push(p.description)
      if (p.shortDescription) haystacks.push(p.shortDescription)
    }
    for (const p of pages) {
      if (p.content) haystacks.push(p.content)
    }
    for (const s of settings) {
      if (s.value) haystacks.push(s.value)
    }
    const corpus = haystacks.join('\n')

    return items.map((m) => {
      const c = m._count
      const relCount = c.projectImages + c.newsImages + c.serviceImages + c.projectPreviousImages + c.activityPoints
      // Match either full URL or just the filename as a substring.
      const tokens = [m.url, m.filename].filter(Boolean) as string[]
      let mdCount = 0
      for (const t of tokens) {
        if (!t) continue
        const idx = corpus.indexOf(t)
        if (idx !== -1) {
          // count occurrences of the most specific token, then break — avoid double-counting
          // when filename is contained inside url.
          let from = 0
          let n = 0
          while (true) {
            const i = corpus.indexOf(t, from)
            if (i === -1) break
            n++
            from = i + t.length
          }
          mdCount = n
          break
        }
      }
      return { ...m, usedBy: relCount + mdCount, usedInMarkdown: mdCount }
    })
  }

  async summary() {
    const agg = await this.prisma.media.aggregate({
      _count: { _all: true },
      _sum: { size: true },
    })
    return {
      count: agg._count._all,
      totalBytes: Number(agg._sum.size ?? 0),
    }
  }

  async deleteOrphans() {
    // Reuse findAll() — it already counts both relations and markdown references.
    const all = await this.findAll()
    const orphanIds = all.filter((m: any) => m.usedBy === 0).map((m: any) => m.id)
    let deleted = 0
    for (const id of orphanIds) {
      try {
        await this.delete(id)
        deleted++
      } catch {
        /* swallow per-item failure */
      }
    }
    return { deleted }
  }

  /**
   * Check if user can upload more images (daily limit)
   */
  async checkDailyLimit(userId: string, limit: number = 30): Promise<boolean> {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const count = await this.prisma.media.count({
      where: {
        uploadedById: userId,
        createdAt: { gte: oneDayAgo },
      },
    })
    return count < limit
  }

  /**
   * Delete all media uploaded by a user
   * Returns number of deleted files
   */
  async deleteUserMedia(userId: string): Promise<number> {
    const media = await this.prisma.media.findMany({
      where: { uploadedById: userId },
    })

    for (const m of media) {
      await this.delete(m.id)
    }

    this.logger.log(`Deleted ${media.length} media files for user ${userId}`)
    return media.length
  }

  private validateFile(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Файл не загружен')
    }

    if (file.size > mediaConfig.maxFileSize) {
      throw new BadRequestException(
        `Размер файла превышает ${mediaConfig.maxFileSize / 1024 / 1024}MB`,
      )
    }

    // First check mimetype (more reliable after compression)
    if (!mediaConfig.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Недопустимый тип файла. Разрешены: ${mediaConfig.allowedMimeTypes.join(', ')}`,
      )
    }

    // Check extension if present, but allow files without extension if mimetype is valid
    const ext = path.extname(file.originalname).toLowerCase()
    if (ext && !mediaConfig.allowedExtensions.includes(ext)) {
      throw new BadRequestException(
        `Недопустимое расширение файла. Разрешены: ${mediaConfig.allowedExtensions.join(', ')}`,
      )
    }
  }

  // Cron job: каждый час удаляет неиспользуемые изображения старше 2 часов
  // ТОЛЬКО от обычных пользователей (не админов), чтобы не удалить важные картинки
  @Cron(CronExpression.EVERY_HOUR)
  async cleanupUnusedImages() {
    this.logger.log('Starting unused images cleanup...')

    try {
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000)

      // Get admin user IDs (users with roleId - they are staff)
      const staffUsers = await this.prisma.user.findMany({
        where: { roleId: { not: null } },
        select: { id: true },
      })
      const staffUserIds = new Set(staffUsers.map(u => u.id))

      // Find images that are:
      // - Older than 2 hours
      // - Uploaded by NON-staff users (regular Steam users)
      // - Not attached to any relation (serverImages, ourMediaImages, etc.)
      const unusedImages = await this.prisma.media.findMany({
        where: {
          createdAt: { lt: twoHoursAgo },
          uploadedById: { not: null },
          projectImages: { none: {} },
          newsImages: { none: {} },
          serviceImages: { none: {} },
        },
        select: { id: true, filename: true, url: true, uploadedById: true },
      })

      const publicImages = unusedImages.filter(
        (img) => img.uploadedById && !staffUserIds.has(img.uploadedById),
      )

      if (publicImages.length === 0) {
        this.logger.log('No public unused images to cleanup.')
        return
      }

      let deletedCount = 0
      for (const image of publicImages) {
        try {
          await this.delete(image.id)
          deletedCount++
        } catch (error) {
          this.logger.error(`Failed to delete unused image: ${image.filename}`, error)
        }
      }

      this.logger.log(`Unused images cleanup completed. Deleted ${deletedCount} images.`)
    } catch (error) {
      this.logger.error('Unused images cleanup failed', error)
    }
  }

  // Cron job: каждые 3 дня в 3:00 ночи удаляет orphaned файлы (файлы без записей и записи без файлов)
  @Cron('0 3 */3 * *')
  async cleanupOrphanedFiles() {
    this.logger.log('Starting orphaned files cleanup...')

    try {
      const files = await fs.readdir(this.uploadPath)
      const mediaRecords = await this.prisma.media.findMany({
        select: { filename: true },
      })
      const dbFilenames = new Set(mediaRecords.map((m) => m.filename))

      let deletedCount = 0
      for (const file of files) {
        if (!dbFilenames.has(file)) {
          const filePath = path.join(this.uploadPath, file)
          try {
            await fs.unlink(filePath)
            deletedCount++
            this.logger.log(`Deleted orphaned file: ${file}`)
          } catch (error) {
            this.logger.error(`Failed to delete orphaned file: ${file}`, error)
          }
        }
      }

      // Удаляем записи в БД без файлов
      for (const record of mediaRecords) {
        const filePath = path.join(this.uploadPath, record.filename)
        if (!existsSync(filePath)) {
          await this.prisma.media.deleteMany({
            where: { filename: record.filename },
          })
          this.logger.log(`Deleted orphaned DB record: ${record.filename}`)
        }
      }

      this.logger.log(`Cleanup completed. Deleted ${deletedCount} orphaned files.`)
    } catch (error) {
      this.logger.error('Cleanup failed', error)
    }
  }
}

