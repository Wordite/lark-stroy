import { usePermissions } from '@/contexts/PermissionContext'

/**
 * Check if the current user has a specific permission
 * @example
 * const canEditUsers = usePermission('users.edit')
 */
export function usePermission(code: string): boolean {
  const { hasPermission } = usePermissions()
  return hasPermission(code)
}

/**
 * Check if the current user has any of the specified permissions
 * @example
 * const canModifyUsers = useAnyPermission(['users.edit', 'users.delete'])
 */
export function useAnyPermission(codes: string[]): boolean {
  const { hasAnyPermission } = usePermissions()
  return hasAnyPermission(codes)
}

/**
 * Check if the current user has access to a section
 * @example
 * const canAccessUsers = useSection('users')
 */
export function useSection(section: string): boolean {
  const { hasSection } = usePermissions()
  return hasSection(section)
}

/**
 * Get the full permissions object
 */
export function useUserPermissions() {
  const { permissions, isLoading, error } = usePermissions()
  return { permissions, isLoading, error }
}

/**
 * Check if current user is admin (bypasses all permission checks)
 */
export function useIsAdmin(): boolean {
  const { permissions } = usePermissions()
  return permissions?.isAdmin ?? false
}
