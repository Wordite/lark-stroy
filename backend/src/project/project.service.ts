import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { slugify } from '../utils/slug'
import { CreateProjectDto, ProjectImageDto, QueryProjectsDto, UpdateProjectDto } from './dto'

const projectInclude = {
  activity: true,
  images: { orderBy: { order: 'asc' as const }, include: { media: true } },
  previousImage: true,
}

@Injectable()
export class ProjectService {
  constructor(private prisma: PrismaService) {}

  async findAll(q: QueryProjectsDto, opts: { onlyPublished?: boolean } = {}) {
    const page = q.page ?? 1
    const limit = q.limit ?? 12
    const where: any = {}
    if (opts.onlyPublished) where.published = true
    if (q.search) where.title = { contains: q.search, mode: 'insensitive' }
    if (q.activityId) where.activityId = q.activityId
    if (q.activitySlug) where.activity = { slug: q.activitySlug }
    if (q.city) where.city = { equals: q.city, mode: 'insensitive' }
    if (q.year) {
      const start = new Date(Date.UTC(q.year, 0, 1))
      const end = new Date(Date.UTC(q.year + 1, 0, 1))
      where.completedAt = { gte: start, lt: end }
    }
    if (q.areaMin != null || q.areaMax != null) {
      where.area = {}
      if (q.areaMin != null) where.area.gte = q.areaMin
      if (q.areaMax != null) where.area.lte = q.areaMax
    }

    const sort = q.sort ?? 'completedAt'
    const order = q.order ?? 'desc'
    const orderBy =
      sort === 'completedAt'
        ? [{ completedAt: order } as const, { createdAt: 'desc' as const }]
        : [{ createdAt: order } as const]

    const [items, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        include: projectInclude,
        orderBy: orderBy as any,
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.project.count({ where }),
    ])

    return {
      items: items.map(this.shape),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    }
  }

  async findBySlug(slug: string, opts: { onlyPublished?: boolean } = {}) {
    const where: any = { slug }
    if (opts.onlyPublished) where.published = true
    const p = await this.prisma.project.findFirst({ where, include: projectInclude })
    if (!p) throw new NotFoundException('Проект не найден')
    return this.shape(p)
  }

  async findOne(id: string) {
    const p = await this.prisma.project.findUnique({ where: { id }, include: projectInclude })
    if (!p) throw new NotFoundException('Проект не найден')
    return this.shape(p)
  }

  async findMapPoints() {
    const items = await this.prisma.project.findMany({
      where: {
        published: true,
        latitude: { not: null },
        longitude: { not: null },
      },
      select: {
        id: true,
        slug: true,
        title: true,
        city: true,
        area: true,
        latitude: true,
        longitude: true,
        activity: {
          select: { id: true, slug: true, title: true, color: true, iconSvg: true, iconWidth: true, iconHeight: true },
        },
        images: {
          where: { isMain: true },
          take: 1,
          select: { media: { select: { url: true } } },
        },
      },
    })
    return items.map((p) => ({
      ...p,
      mainImage: p.images[0]?.media?.url ?? null,
      images: undefined,
    }))
  }

  async create(data: CreateProjectDto) {
    const slug = data.slug ? slugify(data.slug) : slugify(data.title)
    await this.ensureSlug(slug)
    await this.ensureActivity(data.activityId)

    const created = await this.prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          title: data.title,
          slug,
          description: data.description,
          shortDescription: data.shortDescription,
          activityId: data.activityId,
          area: data.area,
          city: data.city,
          address: data.address,
          latitude: data.latitude,
          longitude: data.longitude,
          completedAt: data.completedAt ? new Date(data.completedAt) : null,
          characteristics: (data.characteristics ?? []) as any,
          published: data.published ?? true,
          previousImageId: data.previousImageId ?? null,
        },
      })

      if (data.images?.length) {
        await this.replaceImages(tx, project.id, data.images)
      }

      return project.id
    })

    return this.findOne(created)
  }

  async update(id: string, data: UpdateProjectDto) {
    const existing = await this.prisma.project.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('Проект не найден')

    let slug = data.slug
    if (slug) {
      slug = slugify(slug)
      await this.ensureSlug(slug, id)
    }
    if (data.activityId) await this.ensureActivity(data.activityId)

    await this.prisma.$transaction(async (tx) => {
      await tx.project.update({
        where: { id },
        data: {
          title: data.title,
          slug,
          description: data.description,
          shortDescription: data.shortDescription,
          activityId: data.activityId,
          area: data.area,
          city: data.city,
          address: data.address,
          latitude: data.latitude,
          longitude: data.longitude,
          completedAt: data.completedAt ? new Date(data.completedAt) : undefined,
          characteristics: data.characteristics as any,
          published: data.published,
          previousImageId: data.previousImageId === undefined ? undefined : data.previousImageId,
        },
      })

      if (data.images) {
        await this.replaceImages(tx, id, data.images)
      }
    })

    return this.findOne(id)
  }

  async remove(id: string) {
    const p = await this.prisma.project.findUnique({ where: { id } })
    if (!p) throw new NotFoundException('Проект не найден')
    await this.prisma.project.delete({ where: { id } })
    return { ok: true }
  }

  private async replaceImages(tx: any, projectId: string, images: ProjectImageDto[]) {
    const mainCount = images.filter((i) => i.isMain).length
    if (mainCount > 1) throw new BadRequestException('Главное изображение может быть только одно')

    await tx.projectImage.deleteMany({ where: { projectId } })
    if (!images.length) return

    const finalImages = images.map((img, idx) => ({
      projectId,
      mediaId: img.mediaId,
      order: img.order ?? idx,
      isMain: img.isMain ?? false,
    }))

    if (!finalImages.some((i) => i.isMain)) finalImages[0].isMain = true

    for (const data of finalImages) {
      await tx.projectImage.create({ data })
    }
  }

  private async ensureSlug(slug: string, excludeId?: string) {
    const e = await this.prisma.project.findUnique({ where: { slug } })
    if (e && e.id !== excludeId) throw new ConflictException('Slug проекта занят')
  }

  private async ensureActivity(id: string) {
    const a = await this.prisma.activity.findUnique({ where: { id } })
    if (!a) throw new BadRequestException('Направление не найдено')
  }

  private shape = (p: any) => ({
    ...p,
    images: p.images.map((img: any) => ({
      id: img.id,
      mediaId: img.mediaId,
      order: img.order,
      isMain: img.isMain,
      url: img.media.url,
      width: undefined,
      height: undefined,
    })),
    mainImage:
      p.images.find((i: any) => i.isMain)?.media?.url ??
      p.images[0]?.media?.url ??
      null,
  })
}
