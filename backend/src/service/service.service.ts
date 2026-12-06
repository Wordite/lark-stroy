import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { slugify } from '../utils/slug'
import { CreateServiceDto, UpdateServiceDto } from './dto'

@Injectable()
export class ServiceService {
  constructor(private prisma: PrismaService) {}

  findAllByActivity(activityId: string) {
    return this.prisma.service.findMany({
      where: { activityId },
      orderBy: { order: 'asc' },
      include: { image: true },
    })
  }

  async findBySlug(activitySlug: string, slug: string) {
    const activity = await this.prisma.activity.findUnique({ where: { slug: activitySlug } })
    if (!activity) throw new NotFoundException('Направление не найдено')
    const s = await this.prisma.service.findFirst({
      where: { activityId: activity.id, slug, published: true },
      include: { image: true, activity: true },
    })
    if (!s) throw new NotFoundException('Услуга не найдена')
    return s
  }

  async findOne(id: string) {
    const s = await this.prisma.service.findUnique({
      where: { id },
      include: { image: true, activity: true },
    })
    if (!s) throw new NotFoundException('Услуга не найдена')
    return s
  }

  async create(data: CreateServiceDto) {
    const activity = await this.prisma.activity.findUnique({ where: { id: data.activityId } })
    if (!activity) throw new BadRequestException('Направление не найдено')

    const slug = data.slug ? slugify(data.slug) : slugify(data.title)
    await this.ensureSlug(data.activityId, slug)

    return this.prisma.service.create({ data: { ...data, slug } })
  }

  async update(id: string, data: UpdateServiceDto) {
    const s = await this.findOne(id)
    let slug = data.slug
    if (slug) {
      slug = slugify(slug)
      await this.ensureSlug(data.activityId ?? s.activityId, slug, id)
    }
    return this.prisma.service.update({
      where: { id },
      data: {
        ...data,
        slug,
        imageId: data.imageId === null ? null : data.imageId,
      } as any,
    })
  }

  async remove(id: string) {
    await this.findOne(id)
    await this.prisma.service.delete({ where: { id } })
    return { ok: true }
  }

  private async ensureSlug(activityId: string, slug: string, excludeId?: string) {
    const e = await this.prisma.service.findFirst({ where: { activityId, slug } })
    if (e && e.id !== excludeId) throw new ConflictException('Slug услуги занят в этом направлении')
  }
}
