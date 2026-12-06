import { Injectable, NotFoundException, ConflictException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { slugify } from '../utils/slug'
import { CreateActivityDto, UpdateActivityDto, UpdateActivityContentDto } from './dto'

function normalizeSvg(svg: string): string {
  return svg.replace(/fill="(?!none\b)[^"]*"/gi, 'fill="currentColor"')
}

const fullInclude = {
  services: {
    orderBy: { order: 'asc' as const },
    include: { image: true },
  },
  whatWeBuildPoints: {
    orderBy: { order: 'asc' as const },
    include: { icon: true },
  },
  manualProjects: {
    orderBy: { order: 'asc' as const },
    select: { projectId: true, order: true },
  },
}

@Injectable()
export class ActivityService {
  constructor(private prisma: PrismaService) {}

  async findAll(opts: { onlyPublished?: boolean } = {}) {
    const items = await this.prisma.activity.findMany({
      where: opts.onlyPublished ? { published: true } : undefined,
      orderBy: [{ order: 'asc' }, { title: 'asc' }],
      include: {
        services: {
          where: opts.onlyPublished ? { published: true } : undefined,
          orderBy: { order: 'asc' },
          include: { image: true },
        },
        _count: { select: { projects: true } },
      },
    })
    return items
  }

  async findBySlug(slug: string, opts: { onlyPublished?: boolean } = {}) {
    const where: any = { slug }
    if (opts.onlyPublished) where.published = true
    const a = await this.prisma.activity.findFirst({
      where,
      include: {
        services: {
          where: opts.onlyPublished ? { published: true } : undefined,
          orderBy: { order: 'asc' },
          include: { image: true },
        },
        whatWeBuildPoints: { orderBy: { order: 'asc' }, include: { icon: true } },
      },
    })
    if (!a) throw new NotFoundException('Направление не найдено')
    return this.shapePublic(a)
  }

  async findOne(id: string) {
    const a = await this.prisma.activity.findUnique({
      where: { id },
      include: fullInclude,
    })
    if (!a) throw new NotFoundException('Направление не найдено')
    return this.shapePublic(a)
  }

  async findOneBySlugAdmin(slug: string) {
    const a = await this.prisma.activity.findUnique({
      where: { slug },
      include: fullInclude,
    })
    if (!a) throw new NotFoundException('Направление не найдено')
    return this.shapePublic(a)
  }

  async create(data: CreateActivityDto) {
    const slug = data.slug ? slugify(data.slug) : slugify(data.title)
    await this.ensureSlug(slug)
    const iconSvg = data.iconSvg ? normalizeSvg(data.iconSvg) : data.iconSvg
    return this.prisma.activity.create({ data: { ...data, iconSvg, slug } })
  }

  async update(id: string, data: UpdateActivityDto) {
    await this.findOne(id)
    let slug = data.slug
    if (slug) {
      slug = slugify(slug)
      await this.ensureSlug(slug, id)
    }
    const patched: any = { ...data, slug }
    if (typeof data.iconSvg === 'string') patched.iconSvg = normalizeSvg(data.iconSvg)
    return this.prisma.activity.update({ where: { id }, data: patched })
  }

  async updateContent(id: string, data: UpdateActivityContentDto) {
    await this.findOne(id)

    await this.prisma.$transaction(async (tx) => {
      if (data.whatWeBuildPoints) {
        await tx.activityWhatWeBuildPoint.deleteMany({ where: { activityId: id } })
        if (data.whatWeBuildPoints.length) {
          await tx.activityWhatWeBuildPoint.createMany({
            data: data.whatWeBuildPoints.slice(0, 5).map((p, i) => ({
              activityId: id,
              text: p.text,
              iconId: p.iconId ?? null,
              order: p.order ?? i,
            })),
          })
        }
      }

      const updateData: any = {}
      if (data.realizationSteps) {
        updateData.realizationSteps = data.realizationSteps.slice(0, 5) as any
      }
      if (data.sliderMode) updateData.sliderMode = data.sliderMode
      if (typeof data.sliderLimit === 'number') updateData.sliderLimit = data.sliderLimit
      if (Object.keys(updateData).length) {
        await tx.activity.update({ where: { id }, data: updateData })
      }

      if (data.sliderManualProjects) {
        await tx.activityManualProject.deleteMany({ where: { activityId: id } })
        if (data.sliderManualProjects.length) {
          await tx.activityManualProject.createMany({
            data: data.sliderManualProjects.map((m, i) => ({
              activityId: id,
              projectId: m.projectId,
              order: m.order ?? i,
            })),
          })
        }
      }
    })

    return this.findOne(id)
  }

  async getActivityPagePublic(slug: string) {
    const a = await this.prisma.activity.findFirst({
      where: { slug, published: true },
      include: {
        services: {
          where: { published: true },
          orderBy: { order: 'asc' },
          include: { image: true },
        },
        whatWeBuildPoints: { orderBy: { order: 'asc' }, include: { icon: true } },
        manualProjects: {
          orderBy: { order: 'asc' },
          include: {
            project: {
              include: {
                activity: true,
                images: { orderBy: { order: 'asc' }, include: { media: true } },
              },
            },
          },
        },
      },
    })
    if (!a) throw new NotFoundException('Направление не найдено')

    const projectInclude = {
      activity: true,
      images: { orderBy: { order: 'asc' as const }, include: { media: true } },
    }

    let projects: any[] = []
    if (a.sliderMode === 'manual') {
      projects = a.manualProjects.map((m: any) => m.project)
    } else if (a.sliderMode === 'latest_by_category') {
      projects = await this.prisma.project.findMany({
        where: { published: true, activityId: a.id },
        orderBy: [{ completedAt: 'desc' }, { createdAt: 'desc' }],
        take: a.sliderLimit ?? 8,
        include: projectInclude,
      })
    } else {
      projects = await this.prisma.project.findMany({
        where: { published: true },
        orderBy: [{ completedAt: 'desc' }, { createdAt: 'desc' }],
        take: a.sliderLimit ?? 8,
        include: projectInclude,
      })
    }

    const shapedProjects = projects.map((p) => ({
      ...p,
      images: p.images.map((img: any) => ({
        id: img.id,
        mediaId: img.mediaId,
        order: img.order,
        isMain: img.isMain,
        url: img.media.url,
      })),
      mainImage:
        p.images.find((i: any) => i.isMain)?.media?.url ??
        p.images[0]?.media?.url ??
        null,
    }))

    return {
      id: a.id,
      title: a.title,
      slug: a.slug,
      description: a.description,
      color: a.color,
      iconSvg: a.iconSvg,
      iconWidth: a.iconWidth,
      iconHeight: a.iconHeight,
      services: a.services,
      whatWeBuildPoints: a.whatWeBuildPoints.map((p: any) => ({
        id: p.id,
        text: p.text,
        iconId: p.iconId,
        iconUrl: p.icon?.url ?? null,
        order: p.order,
      })),
      realizationSteps: a.realizationSteps,
      sliderProjects: shapedProjects,
    }
  }

  async remove(id: string) {
    await this.findOne(id)
    await this.prisma.activity.delete({ where: { id } })
    return { ok: true }
  }

  private shapePublic(a: any) {
    return {
      ...a,
      whatWeBuildPoints: (a.whatWeBuildPoints ?? []).map((p: any) => ({
        id: p.id,
        text: p.text,
        iconId: p.iconId,
        iconUrl: p.icon?.url ?? null,
        order: p.order,
      })),
    }
  }

  private async ensureSlug(slug: string, excludeId?: string) {
    const e = await this.prisma.activity.findUnique({ where: { slug } })
    if (e && e.id !== excludeId) throw new ConflictException('Slug направления занят')
  }
}
