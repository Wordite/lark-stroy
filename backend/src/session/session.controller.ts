import { Controller, Get, Req, UnauthorizedException, ForbiddenException } from '@nestjs/common'
import type { Request } from 'express'
import { PrismaService } from '../prisma/prisma.service'
import { authAdmin } from '../lib/auth/auth'
import { fromNodeHeaders } from 'better-auth/node'
import { PermissionService } from '../permission/permission.service'

@Controller('api/session')
export class SessionController {
  constructor(
    private prisma: PrismaService,
    private permissionService: PermissionService,
  ) {}

  @Get('admin/permissions')
  async getAdminPermissions(@Req() req: Request) {
    try {
      const session = await authAdmin.api.getSession({
        headers: fromNodeHeaders(req.headers),
      })

      if (!session?.user) throw new UnauthorizedException('Требуется авторизация')

      const user = await this.prisma.user.findUnique({
        where: { id: session.user.id },
        select: { emailVerified: true, roleData: { select: { level: true } } },
      })

      const userRoleLevel = user?.roleData?.level || 1
      if (userRoleLevel > 1 && !user?.emailVerified) {
        throw new ForbiddenException('EMAIL_NOT_VERIFIED')
      }

      const permissions = await this.permissionService.getUserPermissions(session.user.id)

      return {
        ...permissions,
        userId: session.user.id,
        userName: session.user.name,
      }
    } catch (error) {
      if (error instanceof UnauthorizedException || error instanceof ForbiddenException) throw error
      console.error('Error getting admin permissions:', error)
      throw new UnauthorizedException('Ошибка получения прав доступа')
    }
  }

  @Get('admin/permissions/all')
  async getAllPermissions(@Req() req: Request) {
    try {
      const session = await authAdmin.api.getSession({
        headers: fromNodeHeaders(req.headers),
      })

      if (!session?.user) throw new UnauthorizedException('Требуется авторизация')

      const userPerms = await this.permissionService.getUserPermissions(session.user.id)
      if (!userPerms.isAdmin && !userPerms.permissions.includes('roles.view')) {
        throw new UnauthorizedException('Недостаточно прав')
      }

      return this.permissionService.getAllPermissions()
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error
      console.error('Error getting all permissions:', error)
      throw new UnauthorizedException('Ошибка получения списка прав')
    }
  }
}
