import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { slugify } from '../utils/slug'
import { CreateNewsDto, QueryNewsDto, UpdateNewsDto } from './dto'

@Injectable()
export class NewsService {
  constructor(private prisma: PrismaService) {}

  async findAll(q: QueryNewsDto, opts: { onlyPublished?: boolean } = {}) {
    const page = q.page ?? 1
    const limit = q.limit ?? 12
    const where = opts.onlyPublished ? { published: true } : {}
    const [items, total] = await Promise.all([
      this.prisma.news.findMany({
        where,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        include: { image: true },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.news.count({ where }),
    ])
    return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } }
  }

  async findBySlug(slug: string) {
    const n = await this.prisma.news.findFirst({
      where: { slug, published: true },
      include: { image: true },
    })
    if (!n) throw new NotFoundException('Новость не найдена')
    return n
  }

  async findOne(id: string) {
    const n = await this.prisma.news.findUnique({ where: { id }, include: { image: true } })
    if (!n) throw new NotFoundException('Новость не найдена')
    return n
  }

  async create(data: CreateNewsDto) {
    const slug = data.slug ? slugify(data.slug) : slugify(data.title)
    await this.ensureSlug(slug)
    return this.prisma.news.create({
      data: {
        ...data,
        slug,
        publishedAt: data.published ? new Date() : null,
      },
    })
  }

  async update(id: string, data: UpdateNewsDto) {
    const existing = await this.findOne(id)
    let slug = data.slug
    if (slug) {
      slug = slugify(slug)
      await this.ensureSlug(slug, id)
    }
    const becomingPublished = data.published === true && !existing.published
    return this.prisma.news.update({
      where: { id },
      data: {
        ...data,
        slug,
        imageId: data.imageId === null ? null : data.imageId,
        publishedAt: becomingPublished ? new Date() : undefined,
      } as any,
    })
  }

  async remove(id: string) {
    await this.findOne(id)
    await this.prisma.news.delete({ where: { id } })
    return { ok: true }
  }

  private async ensureSlug(slug: string, excludeId?: string) {
    const e = await this.prisma.news.findUnique({ where: { slug } })
    if (e && e.id !== excludeId) throw new ConflictException('Slug новости занят')
  }
}
