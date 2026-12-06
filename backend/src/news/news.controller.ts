import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common'
import { NewsService } from './news.service'
import { CreateNewsDto, QueryNewsDto, UpdateNewsDto } from './dto'
import { RequirePermission } from '../utils/decorators/permission.decorator'

@Controller('api/news')
export class NewsController {
  constructor(private readonly service: NewsService) {}

  @Get()
  findAll(@Query() q: QueryNewsDto) {
    return this.service.findAll(q, { onlyPublished: true })
  }

  @Get('slug/:slug')
  bySlug(@Param('slug') slug: string) {
    return this.service.findBySlug(slug)
  }

  @Get('admin')
  @RequirePermission('content.edit')
  findAllAdmin(@Query() q: QueryNewsDto) {
    return this.service.findAll(q)
  }

  @Get(':id')
  @RequirePermission('content.edit')
  findOne(@Param('id') id: string) { return this.service.findOne(id) }

  @Post()
  @RequirePermission('content.edit')
  create(@Body() body: CreateNewsDto) { return this.service.create(body) }

  @Put(':id')
  @RequirePermission('content.edit')
  update(@Param('id') id: string, @Body() body: UpdateNewsDto) { return this.service.update(id, body) }

  @Delete(':id')
  @RequirePermission('content.edit')
  remove(@Param('id') id: string) { return this.service.remove(id) }
}
