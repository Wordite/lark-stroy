import { Body, Controller, Get, Param, Put } from '@nestjs/common'
import { HomeContentService } from './home-content.service'
import { UpdateHomeBlockDto } from './dto'
import { RequirePermission } from '../utils/decorators/permission.decorator'

@Controller('api/home-content')
export class HomeContentController {
  constructor(private readonly service: HomeContentService) {}

  @Get()
  getPublic() {
    return this.service.getPublic()
  }

  @Get('admin')
  @RequirePermission('content.edit')
  listAdmin() {
    return this.service.listAdmin()
  }

  @Get('admin/:key')
  @RequirePermission('content.edit')
  getOne(@Param('key') key: string) {
    return this.service.getOneAdmin(key)
  }

  @Put('admin/:key')
  @RequirePermission('content.edit')
  update(@Param('key') key: string, @Body() body: UpdateHomeBlockDto) {
    return this.service.update(key, body)
  }
}
