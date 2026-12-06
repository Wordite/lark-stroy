import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common'
import { ActivityService } from './activity.service'
import { CreateActivityDto, UpdateActivityDto, UpdateActivityContentDto } from './dto'
import { RequirePermission } from '../utils/decorators/permission.decorator'

@Controller('api/activities')
export class ActivityController {
  constructor(private readonly service: ActivityService) {}

  @Get()
  findAll() { return this.service.findAll({ onlyPublished: true }) }

  @Get('slug/:slug')
  findBySlug(@Param('slug') slug: string) {
    return this.service.findBySlug(slug, { onlyPublished: true })
  }

  @Get('page/:slug')
  getPage(@Param('slug') slug: string) {
    return this.service.getActivityPagePublic(slug)
  }

  @Get('admin')
  @RequirePermission('content.edit')
  adminFindAll() { return this.service.findAll() }

  @Get('admin/slug/:slug')
  @RequirePermission('content.edit')
  adminBySlug(@Param('slug') slug: string) { return this.service.findOneBySlugAdmin(slug) }

  @Get(':id')
  @RequirePermission('content.edit')
  findOne(@Param('id') id: string) { return this.service.findOne(id) }

  @Post()
  @RequirePermission('content.edit')
  create(@Body() body: CreateActivityDto) { return this.service.create(body) }

  @Put(':id')
  @RequirePermission('content.edit')
  update(@Param('id') id: string, @Body() body: UpdateActivityDto) { return this.service.update(id, body) }

  @Put(':id/content')
  @RequirePermission('content.edit')
  updateContent(@Param('id') id: string, @Body() body: UpdateActivityContentDto) {
    return this.service.updateContent(id, body)
  }

  @Delete(':id')
  @RequirePermission('content.edit')
  remove(@Param('id') id: string) { return this.service.remove(id) }
}
