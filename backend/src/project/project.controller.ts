import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common'
import { ProjectService } from './project.service'
import { CreateProjectDto, QueryProjectsDto, UpdateProjectDto } from './dto'
import { RequirePermission } from '../utils/decorators/permission.decorator'

@Controller('api/projects')
export class ProjectController {
  constructor(private readonly service: ProjectService) {}

  @Get()
  findAll(@Query() q: QueryProjectsDto) {
    return this.service.findAll(q, { onlyPublished: true })
  }

  @Get('map')
  findMap() {
    return this.service.findMapPoints()
  }

  @Get('slug/:slug')
  findBySlug(@Param('slug') slug: string) {
    return this.service.findBySlug(slug, { onlyPublished: true })
  }

  @Get('admin')
  @RequirePermission('projects.view')
  findAllAdmin(@Query() q: QueryProjectsDto) {
    return this.service.findAll(q)
  }

  @Get(':id')
  @RequirePermission('projects.view')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id)
  }

  @Post()
  @RequirePermission('projects.edit')
  create(@Body() body: CreateProjectDto) {
    return this.service.create(body)
  }

  @Put(':id')
  @RequirePermission('projects.edit')
  update(@Param('id') id: string, @Body() body: UpdateProjectDto) {
    return this.service.update(id, body)
  }

  @Delete(':id')
  @RequirePermission('projects.edit')
  remove(@Param('id') id: string) {
    return this.service.remove(id)
  }
}
