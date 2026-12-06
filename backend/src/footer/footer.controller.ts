import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common'
import { FooterService } from './footer.service'
import { RequirePermission } from '../utils/decorators/permission.decorator'

@Controller('api/footer')
export class FooterController {
  constructor(private readonly footerService: FooterService) {}

  @Get()
  async getPublic() {
    return this.footerService.getPublic()
  }

  @Get('admin/columns')
  @RequirePermission('content.edit')
  async listColumns() {
    return this.footerService.listColumns()
  }

  @Post('admin/columns')
  @RequirePermission('content.edit')
  async createColumn(@Body() body: { title: string; order?: number }) {
    return this.footerService.createColumn(body)
  }

  @Put('admin/columns/:id')
  @RequirePermission('content.edit')
  async updateColumn(@Param('id') id: string, @Body() body: { title?: string; order?: number }) {
    return this.footerService.updateColumn(id, body)
  }

  @Delete('admin/columns/:id')
  @RequirePermission('content.edit')
  async deleteColumn(@Param('id') id: string) {
    return this.footerService.deleteColumn(id)
  }

  @Post('admin/columns/:columnId/links')
  @RequirePermission('content.edit')
  async createLink(
    @Param('columnId') columnId: string,
    @Body() body: { label: string; href: string; order?: number },
  ) {
    return this.footerService.createLink(columnId, body)
  }

  @Put('admin/links/:id')
  @RequirePermission('content.edit')
  async updateLink(
    @Param('id') id: string,
    @Body() body: { label?: string; href?: string; order?: number },
  ) {
    return this.footerService.updateLink(id, body)
  }

  @Delete('admin/links/:id')
  @RequirePermission('content.edit')
  async deleteLink(@Param('id') id: string) {
    return this.footerService.deleteLink(id)
  }
}
