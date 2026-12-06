import { Injectable, NotFoundException, ConflictException, Logger } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { sendEmail } from '../lib/email'
import {
  CreateBlacklistDto,
  CreateLeadDto,
  CreateLeadNoteDto,
  QueryLeadsDto,
  UpdateLeadDto,
} from './dto'

export interface LeadNotificationSettings {
  enabled: boolean
  mode: 'all-admins' | 'roles' | 'users'
  roleIds: string[]
  userIds: string[]
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const NOTIFICATION_KEY = 'lead_notification_settings'
const DEFAULT_SETTINGS: LeadNotificationSettings = {
  enabled: false,
  mode: 'all-admins',
  roleIds: [],
  userIds: [],
}

const PHONE_NORMALIZE_RE = /[^\d+]/g
function normalizePhone(p?: string | null): string {
  if (!p) return ''
  let n = p.replace(PHONE_NORMALIZE_RE, '')
  if (n.startsWith('8') && n.length === 11) n = '+7' + n.slice(1)
  if (!n.startsWith('+') && n.length === 11 && n.startsWith('7')) n = '+' + n
  return n
}

@Injectable()
export class LeadService {
  private readonly logger = new Logger(LeadService.name)
  constructor(private prisma: PrismaService) {}

  // ── Notification settings ─────────────────────────────────────────
  async getNotificationSettings(): Promise<LeadNotificationSettings> {
    const row = await this.prisma.siteSettings.findUnique({ where: { key: NOTIFICATION_KEY } })
    if (!row?.value) return { ...DEFAULT_SETTINGS }
    try {
      const parsed = JSON.parse(row.value)
      return {
        enabled: !!parsed.enabled,
        mode: ['all-admins', 'roles', 'users'].includes(parsed.mode) ? parsed.mode : 'all-admins',
        roleIds: Array.isArray(parsed.roleIds) ? parsed.roleIds : [],
        userIds: Array.isArray(parsed.userIds) ? parsed.userIds : [],
      }
    } catch {
      return { ...DEFAULT_SETTINGS }
    }
  }

  async setNotificationSettings(settings: LeadNotificationSettings) {
    const value = JSON.stringify(settings)
    await this.prisma.siteSettings.upsert({
      where: { key: NOTIFICATION_KEY },
      create: { key: NOTIFICATION_KEY, value },
      update: { value },
    })
    return settings
  }

  async listAdminCandidates() {
    const [users, roles] = await Promise.all([
      this.prisma.user.findMany({
        where: { roleData: { level: { gte: 5 } } },
        select: {
          id: true,
          name: true,
          email: true,
          roleData: { select: { id: true, name: true, level: true } },
        },
        orderBy: [{ roleData: { level: 'desc' } }, { name: 'asc' }],
      }),
      this.prisma.role.findMany({
        where: { level: { gte: 5 } },
        select: { id: true, name: true, level: true, _count: { select: { users: true } } },
        orderBy: { level: 'desc' },
      }),
    ])
    return { users, roles }
  }

  private async resolveRecipients(s: LeadNotificationSettings): Promise<string[]> {
    if (!s.enabled) return []
    if (s.mode === 'users') {
      if (!s.userIds.length) return []
      const users = await this.prisma.user.findMany({
        where: { id: { in: s.userIds } },
        select: { email: true },
      })
      return users.map((u) => u.email).filter(Boolean)
    }
    if (s.mode === 'roles') {
      if (!s.roleIds.length) return []
      const users = await this.prisma.user.findMany({
        where: { roleId: { in: s.roleIds } },
        select: { email: true },
      })
      return users.map((u) => u.email).filter(Boolean)
    }
    // all-admins: anyone with role level >= 8
    const users = await this.prisma.user.findMany({
      where: { roleData: { level: { gte: 8 } } },
      select: { email: true },
    })
    return users.map((u) => u.email).filter(Boolean)
  }

  private async notifyAboutLead(lead: any) {
    try {
      const settings = await this.getNotificationSettings()
      if (!settings.enabled) return
      const recipients = await this.resolveRecipients(settings)
      if (!recipients.length) return

      const subject = `Новая заявка от ${lead.name}`
      const adminUrl = process.env.ADMIN_URL || 'http://localhost:5174'
      const html = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width:600px; margin:0 auto; padding:24px;">
          <h2 style="margin:0 0 16px; color:#111517;">Новая заявка</h2>
          <table style="width:100%; border-collapse:collapse; font-size:14px;">
            <tr><td style="padding:6px 0; color:#555;">Имя:</td><td style="padding:6px 0;"><b>${escapeHtml(lead.name)}</b></td></tr>
            <tr><td style="padding:6px 0; color:#555;">Телефон:</td><td style="padding:6px 0;"><a href="tel:${escapeHtml(lead.phone)}" style="color:#f3bc18; text-decoration:none;">${escapeHtml(lead.phone)}</a></td></tr>
            ${lead.email ? `<tr><td style="padding:6px 0; color:#555;">Email:</td><td style="padding:6px 0;"><a href="mailto:${escapeHtml(lead.email)}" style="color:#f3bc18;">${escapeHtml(lead.email)}</a></td></tr>` : ''}
            ${lead.source ? `<tr><td style="padding:6px 0; color:#555;">Источник:</td><td style="padding:6px 0;">${escapeHtml(lead.source)}</td></tr>` : ''}
            ${lead.message ? `<tr><td style="padding:6px 0; color:#555; vertical-align:top;">Сообщение:</td><td style="padding:6px 0; white-space:pre-wrap;">${escapeHtml(lead.message)}</td></tr>` : ''}
          </table>
          <div style="margin-top:24px;">
            <a href="${adminUrl}/leads" style="display:inline-block; padding:10px 18px; background:#f3bc18; color:#111517; font-weight:600; text-decoration:none; border-radius:6px;">Открыть в админке</a>
          </div>
          <p style="margin-top:24px; color:#888; font-size:12px;">
            Это автоматическое уведомление. Чтобы изменить настройки рассылки —
            войдите в админку и откройте «Заявки → Настройки уведомлений».
          </p>
        </div>
      `
      await Promise.all(
        recipients.map((to) => sendEmail({ to, subject, html }).catch((e) => {
          this.logger.warn(`Lead email to ${to} failed: ${e?.message}`)
        })),
      )
    } catch (e: any) {
      this.logger.warn(`Lead notify failed: ${e?.message}`)
    }
  }

  async findAll(q: QueryLeadsDto) {
    const page = q.page ?? 1
    const limit = q.limit ?? 20
    const where: any = {}
    if (q.status) where.status = q.status
    if (q.assignedToId) where.assignedToId = q.assignedToId
    if (q.phone) where.phone = normalizePhone(q.phone)
    if (q.blacklisted === 'true') where.hidden = true
    else if (q.blacklisted === 'all') {
      // no filter
    } else {
      where.hidden = false
    }

    const [items, total] = await Promise.all([
      this.prisma.lead.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: {
          assignedTo: { select: { id: true, name: true, email: true } },
          _count: { select: { notes: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.lead.count({ where }),
    ])
    return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } }
  }

  async findOne(id: string) {
    const l = await this.prisma.lead.findUnique({
      where: { id },
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        notes: { orderBy: { createdAt: 'desc' } },
      },
    })
    if (!l) throw new NotFoundException('Заявка не найдена')
    return l
  }

  async findByPhone(phone: string) {
    const normalized = normalizePhone(phone)
    const items = await this.prisma.lead.findMany({
      where: { phone: normalized },
      orderBy: { createdAt: 'desc' },
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        notes: { orderBy: { createdAt: 'desc' } },
      },
    })
    const blacklisted = await this.prisma.leadBlacklist.findUnique({ where: { phone: normalized } })
    return { phone: normalized, items, blacklisted }
  }

  async create(data: CreateLeadDto) {
    const normalized = normalizePhone(data.phone)
    const banned = await this.prisma.leadBlacklist.findUnique({ where: { phone: normalized } })
    const lead = await this.prisma.lead.create({
      data: { ...data, phone: normalized, hidden: !!banned },
    })
    if (!banned) {
      // fire-and-forget; we don't want lead creation to fail if SMTP is down
      void this.notifyAboutLead(lead)
    }
    return lead
  }

  async update(id: string, data: UpdateLeadDto) {
    await this.findOne(id)
    return this.prisma.lead.update({
      where: { id },
      data: {
        status: data.status,
        assignedToId: data.assignedToId === null ? null : data.assignedToId,
        note: data.note,
      },
      include: { assignedTo: { select: { id: true, name: true, email: true } } },
    })
  }

  async remove(id: string) {
    await this.findOne(id)
    await this.prisma.lead.delete({ where: { id } })
    return { ok: true }
  }

  // ── Notes ─────────────────────────────────────────────────────────
  async addNote(leadId: string, dto: CreateLeadNoteDto, author: { id?: string; name: string }) {
    await this.findOne(leadId)
    return this.prisma.leadNote.create({
      data: {
        leadId,
        body: dto.body,
        authorId: author.id ?? null,
        authorName: author.name,
      },
    })
  }

  async listNotes(leadId: string) {
    return this.prisma.leadNote.findMany({
      where: { leadId },
      orderBy: { createdAt: 'desc' },
    })
  }

  async removeNote(noteId: string) {
    const n = await this.prisma.leadNote.findUnique({ where: { id: noteId } })
    if (!n) throw new NotFoundException('Заметка не найдена')
    await this.prisma.leadNote.delete({ where: { id: noteId } })
    return { ok: true }
  }

  // ── Blacklist ─────────────────────────────────────────────────────
  async listBlacklist() {
    const items = await this.prisma.leadBlacklist.findMany({ orderBy: { createdAt: 'desc' } })
    const phones = items.map((i) => i.phone)
    const counts = phones.length
      ? await this.prisma.lead.groupBy({
          by: ['phone'],
          where: { phone: { in: phones } },
          _count: { _all: true },
        })
      : []
    const countMap = Object.fromEntries(counts.map((c) => [c.phone, c._count._all]))
    return items.map((i) => ({ ...i, leadsCount: countMap[i.phone] ?? 0 }))
  }

  async addToBlacklist(dto: CreateBlacklistDto, author: { id?: string }) {
    const normalized = normalizePhone(dto.phone)
    const existing = await this.prisma.leadBlacklist.findUnique({ where: { phone: normalized } })
    if (existing) throw new ConflictException('Этот номер уже в чёрном списке')
    const created = await this.prisma.leadBlacklist.create({
      data: {
        phone: normalized,
        reason: dto.reason,
        createdById: author.id ?? null,
      },
    })
    // Hide all existing leads from this phone.
    await this.prisma.lead.updateMany({ where: { phone: normalized }, data: { hidden: true } })
    return created
  }

  async removeFromBlacklist(id: string) {
    const item = await this.prisma.leadBlacklist.findUnique({ where: { id } })
    if (!item) throw new NotFoundException('Запись не найдена')
    await this.prisma.leadBlacklist.delete({ where: { id } })
    // Un-hide leads from this phone (they'll be visible again).
    await this.prisma.lead.updateMany({ where: { phone: item.phone }, data: { hidden: false } })
    return { ok: true }
  }
}
