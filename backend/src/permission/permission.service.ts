import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

export interface UserPermissions {
  isAdmin: boolean
  roleLevel: number
  permissions: string[]
}

@Injectable()
export class PermissionService {
  constructor(private prisma: PrismaService) {}

  async getUserPermissions(userId: string): Promise<UserPermissions> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        roleData: {
          include: {
            permissions: { include: { permission: true } },
          },
        },
      },
    })

    if (!user || !user.roleData) {
      return { isAdmin: false, roleLevel: 1, permissions: [] }
    }

    const role = user.roleData
    const isAdmin = role.level >= 10

    if (isAdmin) {
      return {
        isAdmin: true,
        roleLevel: role.level,
        permissions: await this.getAllPermissionCodes(),
      }
    }

    return {
      isAdmin,
      roleLevel: role.level,
      permissions: role.permissions.map((rp) => rp.permission.code),
    }
  }

  async hasPermission(userId: string, permissionCode: string): Promise<boolean> {
    const perms = await this.getUserPermissions(userId)
    if (perms.isAdmin) return true
    return perms.permissions.includes(permissionCode)
  }

  async hasAnyPermission(userId: string, permissionCodes: string[]): Promise<boolean> {
    const perms = await this.getUserPermissions(userId)
    if (perms.isAdmin) return true
    return permissionCodes.some((code) => perms.permissions.includes(code))
  }

  async hasSection(userId: string, section: string): Promise<boolean> {
    const perms = await this.getUserPermissions(userId)
    if (perms.isAdmin) return true
    return perms.permissions.some((p) => p.startsWith(`${section}.`))
  }

  async getAllPermissionCodes(): Promise<string[]> {
    const permissions = await this.prisma.permission.findMany({ select: { code: true } })
    return permissions.map((p) => p.code)
  }

  async getAllPermissions() {
    const permissions = await this.prisma.permission.findMany({
      orderBy: [{ section: 'asc' }, { action: 'asc' }],
    })

    const grouped: Record<string, typeof permissions> = {}
    for (const perm of permissions) {
      if (!grouped[perm.section]) grouped[perm.section] = []
      grouped[perm.section].push(perm)
    }

    return { permissions, grouped }
  }

  async canAssignRole(userId: string, roleId: string): Promise<boolean> {
    const perms = await this.getUserPermissions(userId)
    if (perms.isAdmin) return true
    const targetRole = await this.prisma.role.findUnique({
      where: { id: roleId },
      select: { level: true },
    })
    if (!targetRole) return false
    return targetRole.level < perms.roleLevel
  }
}
