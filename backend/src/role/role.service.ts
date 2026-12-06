import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import type { CreateRoleDto, UpdateRoleDto } from './dto'

@Injectable()
export class RoleService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.role.findMany({
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { users: true } },
      },
      orderBy: { level: 'asc' },
    })
  }

  async findOne(id: string) {
    const role = await this.prisma.role.findUnique({
      where: { id },
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { users: true } },
      },
    })
    if (!role) throw new NotFoundException('Роль не найдена')
    return role
  }

  async create(data: CreateRoleDto) {
    if (['user', 'admin'].includes(data.name.toLowerCase())) {
      throw new BadRequestException('Имя "user" или "admin" зарезервировано')
    }

    const existing = await this.prisma.role.findUnique({ where: { name: data.name } })
    if (existing) throw new BadRequestException('Роль с таким именем уже существует')

    if (data.level < 2 || data.level > 9) {
      throw new BadRequestException('Уровень роли должен быть от 2 до 9')
    }

    const role = await this.prisma.role.create({
      data: { name: data.name, description: data.description, level: data.level },
    })

    if (data.permissions?.length) {
      await this.updatePermissions(role.id, data.permissions)
    }

    return this.findOne(role.id)
  }

  async update(id: string, data: UpdateRoleDto) {
    const role = await this.findOne(id)

    if (role.level === 1 || role.name === 'user') {
      throw new ForbiddenException('Роль "user" нельзя изменять')
    }
    if (role.level >= 10 || role.name === 'admin') {
      throw new ForbiddenException('Роль "admin" нельзя изменять')
    }

    if (data.name && data.name !== role.name) {
      if (['user', 'admin'].includes(data.name.toLowerCase())) {
        throw new BadRequestException('Имя зарезервировано')
      }
      const existing = await this.prisma.role.findUnique({ where: { name: data.name } })
      if (existing) throw new BadRequestException('Роль с таким именем уже существует')
    }

    if (data.level !== undefined && (data.level < 2 || data.level > 9)) {
      throw new BadRequestException('Уровень роли должен быть от 2 до 9')
    }

    await this.prisma.role.update({
      where: { id },
      data: { name: data.name, description: data.description, level: data.level },
    })

    if (data.permissions !== undefined) {
      await this.updatePermissions(id, data.permissions)
    }

    return this.findOne(id)
  }

  async delete(id: string) {
    const role = await this.findOne(id)

    if (role.level === 1 || role.name === 'user') {
      throw new ForbiddenException('Роль "user" нельзя удалять')
    }
    if (role.level >= 10 || role.name === 'admin') {
      throw new ForbiddenException('Роль "admin" нельзя удалять')
    }
    if (role.isSystem) throw new ForbiddenException('Системные роли нельзя удалять')

    const userRole = await this.prisma.role.findUnique({ where: { name: 'user' } })
    if (!userRole) throw new BadRequestException('Базовая роль "user" не найдена')

    await this.prisma.$transaction(async (tx) => {
      const affected = await tx.user.findMany({
        where: { roleId: id },
        select: { id: true },
      })
      const ids = affected.map((u) => u.id)
      if (ids.length > 0) {
        await tx.user.updateMany({
          where: { roleId: id },
          data: { roleId: userRole.id, role: 'user' },
        })
        await tx.session.deleteMany({ where: { userId: { in: ids } } })
      }
      await tx.role.delete({ where: { id } })
    })

    return { message: 'Роль удалена', affectedUsersCount: role._count.users }
  }

  async updatePermissions(roleId: string, permissionCodes: string[]) {
    await this.prisma.rolePermission.deleteMany({ where: { roleId } })

    if (permissionCodes.length === 0) return

    const permissions = await this.prisma.permission.findMany({
      where: { code: { in: permissionCodes } },
      select: { id: true },
    })

    await this.prisma.rolePermission.createMany({
      data: permissions.map((p) => ({ roleId, permissionId: p.id })),
    })
  }

  async getAvailablePermissions() {
    const permissions = await this.prisma.permission.findMany({
      orderBy: [{ section: 'asc' }, { action: 'asc' }],
    })
    const grouped: Record<string, typeof permissions> = {}
    for (const p of permissions) {
      if (!grouped[p.section]) grouped[p.section] = []
      grouped[p.section].push(p)
    }
    return { permissions, grouped }
  }
}
