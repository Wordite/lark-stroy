import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { authAdmin, UserRole } from '../../lib/auth/auth'
import { ROLE_KEY } from '../decorators/role.decorator'
import { PERMISSION_KEY } from '../decorators/permission.decorator'
import { fromNodeHeaders } from 'better-auth/node'
import { PrismaService } from '../../prisma/prisma.service'
import { PermissionService, UserPermissions } from '../../permission/permission.service'
import { STAFF_KEY } from '../decorators/staff.decorator'

const MIN_ROLE_FOR_PERMISSIONS = 2

// Backward compatibility mapping for string roles
const LEGACY_ROLE_HIERARCHY: Record<string, number> = {
  user: 1,
  manager: 2,
  admin: 3,
}

@Injectable()
export class RoleGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
    private permissionService: PermissionService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRole = this.reflector.getAllAndOverride<UserRole>(ROLE_KEY, [
      context.getHandler(),
      context.getClass(),
    ])

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ])

    const isForStaff = this.reflector.getAllAndOverride<boolean>(STAFF_KEY, [context.getHandler(), context.getClass()])

    // If no role or permission requirement, allow access
    if (!requiredRole && !isForStaff && (!requiredPermissions || requiredPermissions.length === 0)) {
      return true
    }

    const request = context.switchToHttp().getRequest()

    const session = await authAdmin.api.getSession({
      headers: fromNodeHeaders(request.headers),
    })

    if (!session) {
      throw new UnauthorizedException('Требуется авторизация')
    }

    // Get user's role level from database
    const user = await this.prisma.user.findUnique({
      where: { id: session.user.id },
      include: { roleData: true },
    })

    if (!user) {
      throw new UnauthorizedException('Пользователь не найден')
    }

    // Check email verification for admin panel users (role level > 1)
    const userRoleLevel = user.roleData?.level || LEGACY_ROLE_HIERARCHY[(session.user as any).role] || 1
    if (userRoleLevel > 1 && !user.emailVerified) {
      throw new ForbiddenException('EMAIL_NOT_VERIFIED')
    }

    // Get user permissions
    const userPermissions = await this.permissionService.getUserPermissions(user.id)

    let userLevel: number = userPermissions.roleLevel

    if (userLevel < MIN_ROLE_FOR_PERMISSIONS) {
      throw new ForbiddenException(':(')
    }

    // Fallback for legacy string role if no roleData
    if (!user.roleData) {
      const legacyRole = ((session.user as any).role as string) || 'user'
      userLevel = LEGACY_ROLE_HIERARCHY[legacyRole] || 1
    }

    // Check role requirement (legacy @Role decorator)
    if (requiredRole) {
      let requiredLevel: number

      if (requiredRole === 'admin' || requiredRole === 'manager' || requiredRole === 'user') {
        const dbRole = await this.prisma.role.findUnique({
          where: { name: requiredRole },
          select: { level: true },
        })

        if (dbRole) {
          requiredLevel = dbRole.level
        } else {
          requiredLevel = LEGACY_ROLE_HIERARCHY[requiredRole] || 1
        }
      } else {
        const dbRole = await this.prisma.role.findUnique({
          where: { name: requiredRole },
          select: { level: true },
        })

        if (!dbRole) {
          throw new ForbiddenException(`Роль '${requiredRole}' не найдена`)
        }

        requiredLevel = dbRole.level
      }

      if (userLevel < requiredLevel) {
        throw new ForbiddenException('Недостаточно прав для доступа')
      }
    }

    // Check permission requirement (new @RequirePermission decorator)
    if (requiredPermissions && requiredPermissions.length > 0) {
      // Admin bypasses all permission checks
      if (!userPermissions.isAdmin) {
        // Check if user has ANY of the required permissions
        const hasPermission = requiredPermissions.some((perm) => userPermissions.permissions.includes(perm))

        if (!hasPermission) {
          throw new ForbiddenException('Недостаточно прав для этого действия')
        }
      }
    }

    // Attach to request for later use
    request.session = session
    request.user = user
    request.userPermissions = userPermissions

    return true
  }
}
