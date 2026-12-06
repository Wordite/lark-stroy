import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { slugify } from '../utils/slug'
import { CreatePageDto, UpdatePageDto } from './dto'

@Injectable()
export class PageService {
  constructor(private prisma: PrismaService) {}

  async findAll(opts: { onlyPublished?: boolean } = {}) {
    return this.prisma.page.findMany({
      where: opts.onlyPublished ? { published: true } : {},
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    })
  }

  async findBySlug(slug: string) {
    const p = await this.prisma.page.findFirst({ where: { slug, published: true } })
    if (!p) throw new NotFoundException('Страница не найдена')
    return p
  }

  async findOne(id: string) {
    const p = await this.prisma.page.findUnique({ where: { id } })
    if (!p) throw new NotFoundException('Страница не найдена')
    return p
  }

  async create(data: CreatePageDto) {
    const slug = data.slug ? slugify(data.slug) : slugify(data.title)
    await this.ensureSlug(slug)
    return this.prisma.page.create({ data: { ...data, slug } })
  }

  async update(id: string, data: UpdatePageDto) {
    await this.findOne(id)
    let slug = data.slug
    if (slug) {
      slug = slugify(slug)
      await this.ensureSlug(slug, id)
    }
    return this.prisma.page.update({ where: { id }, data: { ...data, slug } as any })
  }

  async remove(id: string) {
    await this.findOne(id)
    await this.prisma.page.delete({ where: { id } })
    return { ok: true }
  }

  private async ensureSlug(slug: string, excludeId?: string) {
    const e = await this.prisma.page.findUnique({ where: { slug } })
    if (e && e.id !== excludeId) throw new ConflictException('Slug страницы занят')
  }
}
