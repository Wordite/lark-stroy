import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { HomeBlockMode, UpdateHomeBlockDto } from './dto'

const KNOWN_BLOCKS = [
  'hero',
  'what_we_build',
  'before_after',
  'realization',
  'our_mission',
  'realization_road',
] as const

const FIXED_LIMITS: Record<string, number> = {
  realization: 3,
}

@Injectable()
export class HomeContentService {
  constructor(private prisma: PrismaService) {}

  async getPublic() {
    const blocks = await this.prisma.homeBlock.findMany({
      include: {
        activity: true,
        news: { include: { image: true } },
        manualProjects: {
          orderBy: { order: 'asc' },
          include: {
            project: {
              include: {
                activity: true,
                images: { orderBy: { order: 'asc' }, include: { media: true } },
                previousImage: true,
              },
            },
          },
        },
      },
    })

    const result: Record<string, any> = {}
    for (const block of blocks) {
      result[block.key] = await this.materialize(block)
    }
    return result
  }

  async listAdmin() {
    return this.prisma.homeBlock.findMany({
      include: {
        activity: { select: { id: true, title: true } },
        news: { select: { id: true, title: true } },
        manualProjects: {
          orderBy: { order: 'asc' },
          select: { projectId: true, order: true },
        },
      },
    })
  }

  async getOneAdmin(key: string) {
    let block = await this.prisma.homeBlock.findUnique({
      where: { key },
      include: {
        manualProjects: {
          orderBy: { order: 'asc' },
          select: { projectId: true, order: true },
        },
      },
    })
    if (!block) {
      block = await this.prisma.homeBlock.create({
        data: { key, mode: 'latest' },
        include: {
          manualProjects: { orderBy: { order: 'asc' }, select: { projectId: true, order: true } },
        },
      })
    }
    return block
  }

  async update(key: string, data: UpdateHomeBlockDto) {
    const existing = await this.prisma.homeBlock.findUnique({ where: { key } })

    const limit = key in FIXED_LIMITS ? FIXED_LIMITS[key] : data.limit

    const baseData: any = {
      title: data.title,
      subtitle: data.subtitle,
      mode: data.mode,
      activityId: data.activityId === null ? null : data.activityId,
      limit,
      newsId: data.newsId === null ? null : data.newsId,
      config: data.config,
    }

    const block = existing
      ? await this.prisma.homeBlock.update({ where: { key }, data: baseData })
      : await this.prisma.homeBlock.create({ data: { key, ...baseData } })

    if (data.manualProjects) {
      await this.prisma.homeBlockProject.deleteMany({ where: { homeBlockId: block.id } })
      if (data.manualProjects.length) {
        const projectsToInsert = key === 'realization'
          ? data.manualProjects.slice(0, 3)
          : data.manualProjects
        await this.prisma.homeBlockProject.createMany({
          data: projectsToInsert.map((m, i) => ({
            homeBlockId: block.id,
            projectId: m.projectId,
            order: m.order ?? i,
          })),
        })
      }
    }

    return this.getOneAdmin(key)
  }

  private async materialize(block: any) {
    if (block.key === 'our_mission') {
      return this.materializeOurMission(block)
    }
    if (block.key === 'realization_road') {
      return {
        key: block.key,
        title: block.title,
        subtitle: block.subtitle,
        config: block.config,
      }
    }

    const projectInclude = {
      activity: true,
      images: { orderBy: { order: 'asc' as const }, include: { media: true } },
      previousImage: true,
    }

    const requiresPrevious = block.key === 'before_after'
    const baseWhere: any = { published: true }
    if (requiresPrevious) baseWhere.previousImageId = { not: null }

    let projects: any[] = []
    if (block.mode === HomeBlockMode.manual) {
      projects = block.manualProjects.map((mp: any) => mp.project)
      if (requiresPrevious) projects = projects.filter((p) => p.previousImageId)
    } else if (block.mode === HomeBlockMode.latest_by_category && block.activityId) {
      projects = await this.prisma.project.findMany({
        where: { ...baseWhere, activityId: block.activityId },
        orderBy: [{ completedAt: 'desc' }, { createdAt: 'desc' }],
        take: block.limit ?? 6,
        include: projectInclude,
      })
    } else {
      projects = await this.prisma.project.findMany({
        where: baseWhere,
        orderBy: [{ completedAt: 'desc' }, { createdAt: 'desc' }],
        take: block.limit ?? 6,
        include: projectInclude,
      })
    }

    return {
      key: block.key,
      title: block.title,
      subtitle: block.subtitle,
      mode: block.mode,
      activityId: block.activityId,
      newsId: block.newsId,
      news: block.news,
      config: block.config,
      projects: projects.map((p) => ({
        ...p,
        images: p.images.map((img: any) => ({
          id: img.id,
          mediaId: img.mediaId,
          order: img.order,
          isMain: img.isMain,
          url: img.media.url,
        })),
        mainImage:
          p.images.find((i: any) => i.isMain)?.media?.url ?? p.images[0]?.media?.url ?? null,
      })),
    }
  }

  private async materializeOurMission(block: any) {
    const config = (block.config ?? {}) as any
    const metrics = Array.isArray(config.metrics) ? config.metrics : []

    let count: number | null = null
    let area: number | null = null
    const needAuto = metrics.some((m: any) => m.mode === 'auto-count' || m.mode === 'auto-area')
    if (needAuto) {
      const [c, agg] = await Promise.all([
        this.prisma.project.count({ where: { published: true } }),
        this.prisma.project.aggregate({ where: { published: true }, _sum: { area: true } }),
      ])
      count = c
      area = Math.round((agg._sum.area ?? 0))
    }

    const resolvedMetrics = metrics.map((m: any) => {
      const userValue = m.value != null ? String(m.value) : ''
      let value: string
      if (m.mode === 'auto-count') value = `${count ?? 0}${userValue}`
      else if (m.mode === 'auto-area') value = `${area ?? 0}${userValue}`
      else value = userValue || (m.suffix ? `${m.value ?? ''}${m.suffix}` : userValue)
      return { value, label: m.label ?? '', mode: m.mode ?? 'manual' }
    })

    return {
      key: block.key,
      title: block.title ?? config.title ?? '',
      subtitle: block.subtitle ?? config.subtitle ?? '',
      config: { ...config, metrics: resolvedMetrics },
    }
  }
}
