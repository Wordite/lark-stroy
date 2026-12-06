import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common'
import { RoleService } from './role.service'
import { CreateRoleDto, UpdateRoleDto } from './dto'
import { RequirePermission } from '../utils/decorators/permission.decorator'

@Controller('api/roles')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Get()
  @RequirePermission('roles.view')
  async findAll() {
    return this.roleService.findAll()
  }

  @Get(':id')
  @RequirePermission('roles.view')
  async findOne(@Param('id') id: string) {
    return this.roleService.findOne(id)
  }

  @Post()
  @RequirePermission('roles.create')
  async create(@Body() data: CreateRoleDto) {
    return this.roleService.create(data)
  }

  @Put(':id')
  @RequirePermission('roles.edit')
  async update(@Param('id') id: string, @Body() data: UpdateRoleDto) {
    return this.roleService.update(id, data)
  }

  @Delete(':id')
  @RequirePermission('roles.delete')
  async delete(@Param('id') id: string) {
    return this.roleService.delete(id)
  }

  @Get('meta/permissions')
  @RequirePermission('roles.view')
  async getAvailablePermissions() {
    return this.roleService.getAvailablePermissions()
  }
}
