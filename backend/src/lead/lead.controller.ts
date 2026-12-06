import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req } from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import { LeadService } from './lead.service'
import {
  CreateBlacklistDto,
  CreateLeadDto,
  CreateLeadNoteDto,
  NotificationSettingsDto,
  QueryLeadsDto,
  UpdateLeadDto,
} from './dto'
import { RequirePermission } from '../utils/decorators/permission.decorator'
import { Role } from '../utils/decorators/role.decorator'

@Controller('api/leads')
export class LeadController {
  constructor(private readonly service: LeadService) {}

  @Post()
  @Throttle({ medium: { ttl: 60000, limit: 5 } })
  create(@Body() body: CreateLeadDto) {
    return this.service.create(body).then(() => ({ ok: true }))
  }

  // ── Notification settings (admin level 10 only) ──────────────────
  @Get('notification-settings')
  @Role('admin')
  getNotificationSettings() {
    return this.service.getNotificationSettings()
  }

  @Put('notification-settings')
  @Role('admin')
  setNotificationSettings(@Body() body: NotificationSettingsDto) {
    return this.service.setNotificationSettings(body)
  }

  @Get('users-for-notifications')
  @Role('admin')
  async usersForNotifications() {
    return this.service.listAdminCandidates()
  }

  // ── Blacklist (must come before :id routes) ──────────────────────
  @Get('blacklist')
  @RequirePermission('leads.view')
  listBlacklist() {
    return this.service.listBlacklist()
  }

  @Post('blacklist')
  @RequirePermission('leads.edit')
  addToBlacklist(@Body() body: CreateBlacklistDto, @Req() req: any) {
    return this.service.addToBlacklist(body, { id: req.user?.id })
  }

  @Delete('blacklist/:id')
  @RequirePermission('leads.edit')
  removeFromBlacklist(@Param('id') id: string) {
    return this.service.removeFromBlacklist(id)
  }

  // ── By-phone history ─────────────────────────────────────────────
  @Get('by-phone/:phone')
  @RequirePermission('leads.view')
  byPhone(@Param('phone') phone: string) {
    return this.service.findByPhone(phone)
  }

  @Get()
  @RequirePermission('leads.view')
  findAll(@Query() q: QueryLeadsDto) {
    return this.service.findAll(q)
  }

  @Get(':id')
  @RequirePermission('leads.view')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id)
  }

  @Put(':id')
  @RequirePermission('leads.edit')
  update(@Param('id') id: string, @Body() body: UpdateLeadDto) {
    return this.service.update(id, body)
  }

  @Delete(':id')
  @RequirePermission('leads.delete')
  remove(@Param('id') id: string) {
    return this.service.remove(id)
  }

  // ── Notes ────────────────────────────────────────────────────────
  @Get(':id/notes')
  @RequirePermission('leads.view')
  listNotes(@Param('id') id: string) {
    return this.service.listNotes(id)
  }

  @Post(':id/notes')
  @RequirePermission('leads.edit')
  addNote(@Param('id') id: string, @Body() body: CreateLeadNoteDto, @Req() req: any) {
    const author = {
      id: req.user?.id,
      name: req.user?.name || req.user?.email || 'Администратор',
    }
    return this.service.addNote(id, body, author)
  }

  @Delete(':leadId/notes/:noteId')
  @RequirePermission('leads.edit')
  removeNote(@Param('leadId') _leadId: string, @Param('noteId') noteId: string) {
    return this.service.removeNote(noteId)
  }
}
