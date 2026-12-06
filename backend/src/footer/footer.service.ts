import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class FooterService {
  constructor(private prisma: PrismaService) {}

  async getPublic() {
    return this.prisma.footerColumn.findMany({
      orderBy: { order: 'asc' },
      include: { links: { orderBy: { order: 'asc' } } },
    })
  }

  async listColumns() {
    return this.prisma.footerColumn.findMany({
      orderBy: { order: 'asc' },
      include: { links: { orderBy: { order: 'asc' } } },
    })
  }

  async createColumn(data: { title: string; order?: number }) {
    return this.prisma.footerColumn.create({ data })
  }

  async updateColumn(id: string, data: { title?: string; order?: number }) {
    await this.ensureColumn(id)
    return this.prisma.footerColumn.update({ where: { id }, data })
  }

  async deleteColumn(id: string) {
    await this.ensureColumn(id)
    await this.prisma.footerColumn.delete({ where: { id } })
    return { ok: true }
  }

  async createLink(columnId: string, data: { label: string; href: string; order?: number }) {
    await this.ensureColumn(columnId)
    return this.prisma.footerLink.create({ data: { ...data, columnId } })
  }

  async updateLink(id: string, data: { label?: string; href?: string; order?: number }) {
    return this.prisma.footerLink.update({ where: { id }, data })
  }

  async deleteLink(id: string) {
    await this.prisma.footerLink.delete({ where: { id } })
    return { ok: true }
  }

  private async ensureColumn(id: string) {
    const c = await this.prisma.footerColumn.findUnique({ where: { id } })
    if (!c) throw new NotFoundException('Колонка футера не найдена')
  }
}
