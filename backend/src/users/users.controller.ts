import { Controller, Get, Post, Put, Delete, Body, Param, Query, Req } from '@nestjs/common'
import { fromNodeHeaders } from 'better-auth/node'
import { UsersService } from './users.service'
import { CreateUserDto, UpdateUserDto, QueryUsersDto } from './dto'
import { RequirePermission } from '../utils/decorators/permission.decorator'
import type { UserPermissions } from '../permission/permission.service'

@Controller('api/admin/users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermission('users.view')
  async findAll(@Query() query: QueryUsersDto) {
    return this.usersService.findAll(query)
  }

  @Get(':id')
  @RequirePermission('users.view')
  async findOne(@Param('id') id: string) {
    return this.usersService.findOne(id)
  }

  @Post()
  @RequirePermission('users.create')
  async create(@Body() data: CreateUserDto, @Req() req: any) {
    const headers = fromNodeHeaders(req.headers)
    return this.usersService.create(data, headers)
  }

  @Put(':id')
  @RequirePermission('users.edit')
  async update(@Param('id') id: string, @Body() data: UpdateUserDto) {
    return this.usersService.update(id, data)
  }

  @Delete(':id')
  @RequirePermission('users.delete')
  async remove(@Param('id') id: string) {
    return this.usersService.remove(id)
  }
}
