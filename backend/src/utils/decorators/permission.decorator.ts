import { SetMetadata } from '@nestjs/common'

export const PERMISSION_KEY = 'permissions'

/**
 * Decorator to require specific permissions for a route
 * Admin (level 10) bypasses all permission checks
 *
 * @example
 * @RequirePermission('users.view')
 * @RequirePermission('users.edit', 'users.delete') // requires ANY of these
 */
export const RequirePermission = (...permissions: string[]) =>
  SetMetadata(PERMISSION_KEY, permissions)
