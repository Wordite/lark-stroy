import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common'
import { ContactsService } from './contacts.service'
import { CreateSocialLinkDto, UpdateSocialLinkDto } from './dto'
import { RequirePermission } from '../utils/decorators/permission.decorator'

@Controller('api/contacts')
export class ContactsController {
  constructor(private readonly service: ContactsService) {}

  @Get()
  getPublic() { return this.service.getPublic() }

  @Get('admin/settings')
  @RequirePermission('content.edit')
  listSettings() { return this.service.listSettings() }

  @Put('admin/settings')
  @RequirePermission('content.edit')
  upsertSettings(@Body() body: Record<string, string>) {
    return this.service.upsertSettings(body)
  }

  @Delete('admin/settings/:key')
  @RequirePermission('content.edit')
  deleteSetting(@Param('key') key: string) {
    return this.service.deleteSetting(key)
  }

  @Get('admin/socials')
  @RequirePermission('content.edit')
  listSocials() { return this.service.listSocials() }

  @Post('admin/socials')
  @RequirePermission('content.edit')
  createSocial(@Body() body: CreateSocialLinkDto) {
    return this.service.createSocial(body)
  }

  @Put('admin/socials/:id')
  @RequirePermission('content.edit')
  updateSocial(@Param('id') id: string, @Body() body: UpdateSocialLinkDto) {
    return this.service.updateSocial(id, body)
  }

  @Delete('admin/socials/:id')
  @RequirePermission('content.edit')
  deleteSocial(@Param('id') id: string) {
    return this.service.deleteSocial(id)
  }
}
