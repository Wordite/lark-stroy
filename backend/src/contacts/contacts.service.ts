import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { CreateSocialLinkDto, UpdateSocialLinkDto } from './dto'

@Injectable()
export class ContactsService {
  constructor(private prisma: PrismaService) {}

  async getPublic() {
    const [settings, socials] = await Promise.all([
      this.prisma.siteSettings.findMany(),
      this.prisma.socialLink.findMany({ orderBy: { order: 'asc' } }),
    ])
    const settingsMap: Record<string, string> = {}
    for (const s of settings) settingsMap[s.key] = s.value
    return { settings: settingsMap, socials }
  }

  async listSettings() {
    return this.prisma.siteSettings.findMany({ orderBy: { key: 'asc' } })
  }

  async upsertSettings(data: Record<string, string>) {
    const ops = Object.entries(data).map(([key, value]) =>
      this.prisma.siteSettings.upsert({
        where: { key },
        update: { value: String(value ?? '') },
        create: { key, value: String(value ?? '') },
      }),
    )
    await Promise.all(ops)
    return this.listSettings()
  }

  async deleteSetting(key: string) {
    await this.prisma.siteSettings.deleteMany({ where: { key } })
    return { ok: true }
  }

  listSocials() {
    return this.prisma.socialLink.findMany({ orderBy: { order: 'asc' } })
  }

  createSocial(data: CreateSocialLinkDto) {
    return this.prisma.socialLink.create({ data })
  }

  async updateSocial(id: string, data: UpdateSocialLinkDto) {
    await this.ensureSocial(id)
    return this.prisma.socialLink.update({ where: { id }, data })
  }

  async deleteSocial(id: string) {
    await this.ensureSocial(id)
    await this.prisma.socialLink.delete({ where: { id } })
    return { ok: true }
  }

  private async ensureSocial(id: string) {
    const s = await this.prisma.socialLink.findUnique({ where: { id } })
    if (!s) throw new NotFoundException('Соц. ссылка не найдена')
  }
}
