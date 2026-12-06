import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common'
import { ServiceService } from './service.service'
import { CreateServiceDto, UpdateServiceDto } from './dto'
import { RequirePermission } from '../utils/decorators/permission.decorator'

@Controller('api/services')
export class ServiceController {
  constructor(private readonly service: ServiceService) {}

  @Get()
  byActivity(@Query('activityId') activityId: string) {
    return this.service.findAllByActivity(activityId)
  }

  @Get(':activitySlug/:slug')
  bySlug(@Param('activitySlug') a: string, @Param('slug') s: string) {
    return this.service.findBySlug(a, s)
  }

  @Get('id/:id')
  @RequirePermission('content.edit')
  findOne(@Param('id') id: string) { return this.service.findOne(id) }

  @Post()
  @RequirePermission('content.edit')
  create(@Body() body: CreateServiceDto) { return this.service.create(body) }

  @Put(':id')
  @RequirePermission('content.edit')
  update(@Param('id') id: string, @Body() body: UpdateServiceDto) { return this.service.update(id, body) }

  @Delete(':id')
  @RequirePermission('content.edit')
  remove(@Param('id') id: string) { return this.service.remove(id) }
}
