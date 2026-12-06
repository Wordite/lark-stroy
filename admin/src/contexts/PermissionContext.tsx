import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useSession } from '@/shared/api/auth'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000'
const API_URL = `${BASE_URL}/api`

interface UserPermissions {
  isAdmin: boolean
  roleLevel: number
  permissions: string[]
  userId: string
  userName: string
}

interface PermissionContextType {
  permissions: UserPermissions | null
  isLoading: boolean
  error: Error | null
  emailNotVerified: boolean
  hasPermission: (code: string) => boolean
  hasAnyPermission: (codes: string[]) => boolean
  hasSection: (section: string) => boolean
  refetch: () => Promise<void>
}

const PermissionContext = createContext<PermissionContextType | undefined>(undefined)

export function PermissionProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending: isSessionLoading } = useSession()
  const [permissions, setPermissions] = useState<UserPermissions | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [emailNotVerified, setEmailNotVerified] = useState(false)

  const fetchPermissions = async () => {
    if (!session?.user) {
      setPermissions(null)
      setIsLoading(false)
      setEmailNotVerified(false)
      return
    }

    try {
      setIsLoading(true)
      const res = await fetch(`${API_URL}/session/admin/permissions`, {
        credentials: 'include',
      })

      if (!res.ok) {
        // Check if email not verified error
        if (res.status === 403) {
          const errorData = await res.json().catch(() => ({}))
          if (errorData.message === 'EMAIL_NOT_VERIFIED') {
            setEmailNotVerified(true)
            setPermissions(null)
            setError(null)
            setIsLoading(false)
            return
          }
        }
        throw new Error('Failed to fetch permissions')
      }

      const data = await res.json()
      setPermissions(data)
      setError(null)
      setEmailNotVerified(false)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'))
      setPermissions(null)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!isSessionLoading) {
      fetchPermissions()
    }
  }, [session?.user?.id, isSessionLoading])

  const hasPermission = (code: string): boolean => {
    if (!permissions) return false
    if (permissions.isAdmin) return true
    return permissions.permissions.includes(code)
  }

  const hasAnyPermission = (codes: string[]): boolean => {
    if (!permissions) return false
    if (permissions.isAdmin) return true
    return codes.some(code => permissions.permissions.includes(code))
  }

  const hasSection = (section: string): boolean => {
    if (!permissions) return false
    if (permissions.isAdmin) return true
    return permissions.permissions.some(p => p.startsWith(`${section}.`))
  }

  return (
    <PermissionContext.Provider
      value={{
        permissions,
        isLoading: isLoading || isSessionLoading,
        error,
        emailNotVerified,
        hasPermission,
        hasAnyPermission,
        hasSection,
        refetch: fetchPermissions,
      }}
    >
      {children}
    </PermissionContext.Provider>
  )
}

export function usePermissions() {
  const context = useContext(PermissionContext)
  if (context === undefined) {
    throw new Error('usePermissions must be used within a PermissionProvider')
  }
  return context
}
