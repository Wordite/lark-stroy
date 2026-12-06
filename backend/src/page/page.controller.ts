import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common'
import { PageService } from './page.service'
import { CreatePageDto, UpdatePageDto } from './dto'
import { RequirePermission } from '../utils/decorators/permission.decorator'

@Controller('api/pages')
export class PageController {
  constructor(private readonly service: PageService) {}

  @Get()
  findAll() {
    return this.service.findAll({ onlyPublished: true })
  }

  @Get('slug/:slug')
  bySlug(@Param('slug') slug: string) {
    return this.service.findBySlug(slug)
  }

  @Get('admin')
  @RequirePermission('content.edit')
  findAllAdmin() {
    return this.service.findAll()
  }

  @Get(':id')
  @RequirePermission('content.edit')
  findOne(@Param('id') id: string) { return this.service.findOne(id) }

  @Post()
  @RequirePermission('content.edit')
  create(@Body() body: CreatePageDto) { return this.service.create(body) }

  @Put(':id')
  @RequirePermission('content.edit')
  update(@Param('id') id: string, @Body() body: UpdatePageDto) { return this.service.update(id, body) }

  @Delete(':id')
  @RequirePermission('content.edit')
  remove(@Param('id') id: string) { return this.service.remove(id) }
}
