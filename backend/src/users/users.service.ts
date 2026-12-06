import { Injectable, ConflictException, NotFoundException, Logger } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { authAdmin } from '../lib/auth/auth'
import type { CreateUserDto, UpdateUserDto, QueryUsersDto } from './dto'
import type { UserPermissions } from '../permission/permission.service'

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name)

  constructor(private prisma: PrismaService) {}

  async findAll(query: QueryUsersDto, access?: UserPermissions) {
    const {
      search,
      adminsOnly = false,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query

    const canViewRoles = access?.isAdmin || access?.permissions.includes('roles.view')

    const where: any = {}
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
      ]
    }
    if (adminsOnly) where.roleData = { level: { gt: 1 } }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        include: {
          roleData: true,
          sessions: {
            orderBy: { updatedAt: 'desc' },
            take: 1,
            select: { updatedAt: true },
          },
          _count: { select: { sessions: true } },
        },
        orderBy:
          sortBy === 'role' ? { roleData: { level: sortOrder } } : { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ])

    const transformed = users.map((u) => {
      const result: any = {
        ...u,
        lastActivityAt: u.sessions[0]?.updatedAt?.toISOString(),
      }
      if (!canViewRoles && u.roleData) {
        result.roleData = { name: u.roleData.name }
      }
      return result
    })

    return {
      users: transformed,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    }
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        roleData: true,
        sessions: {
          orderBy: { updatedAt: 'desc' },
          take: 1,
          select: { updatedAt: true },
        },
        _count: { select: { sessions: true } },
      },
    })

    if (!user) throw new NotFoundException('Пользователь не найден')

    return { ...user, lastActivityAt: user.sessions[0]?.updatedAt?.toISOString() }
  }

  async create(data: CreateUserDto, headers?: Headers) {
    const existingUser = await this.prisma.user.findUnique({ where: { email: data.email } })
    if (existingUser) throw new ConflictException('Пользователь с таким email уже существует')

    try {
      // admin plugin's createUser bypasses `disableSignUp` and respects admin auth.
      const result: any = await authAdmin.api.createUser({
        body: {
          email: data.email,
          password: data.password || this.generatePassword(),
          name: data.name || data.email.split('@')[0],
          role: 'admin',
        },
        headers: headers as any,
      })

      const userId = result?.user?.id ?? result?.id
      if (!userId) throw new Error('Не удалось создать пользователя')

      if (data.roleId) {
        await this.prisma.user.update({
          where: { id: userId },
          data: { roleId: data.roleId },
        })
      }

      return this.findOne(userId)
    } catch (error: any) {
      this.logger.error('Failed to create user', error?.stack ?? error)
      const reason =
        error?.body?.message ??
        error?.response?.data?.message ??
        error?.message ??
        'Не удалось создать пользователя'
      throw new ConflictException(reason)
    }
  }

  async update(id: string, data: UpdateUserDto) {
    await this.findOne(id)

    const updateData: any = {}
    if (data.name !== undefined) updateData.name = data.name
    if (data.roleId !== undefined) updateData.roleId = data.roleId
    if (data.banned !== undefined) updateData.banned = data.banned
    if (data.banReason !== undefined) updateData.banReason = data.banReason

    return this.prisma.user.update({
      where: { id },
      data: updateData,
      include: { roleData: true },
    })
  }

  async remove(id: string) {
    await this.findOne(id)
    return this.prisma.user.delete({ where: { id } })
  }

  private generatePassword(): string {
    const length = 12
    const charset =
      'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
    let password = ''
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length))
    }
    return password
  }
}
