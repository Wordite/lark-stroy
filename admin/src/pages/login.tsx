import { useState } from 'react'
import { useNavigate } from 'react-router'
import { signIn } from '@/shared/api/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Lock, Eye, EyeOff, Loader2 } from 'lucide-react'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000'
const API_URL = `${BASE_URL}/api`

// Section to route mapping
const SECTION_ROUTES: Record<string, string> = {
  'dashboard': '/dashboard',
  'users': '/users',
  'roles': '/roles',
  'servers': '/servers',
  'logs': '/logs',
  'blog': '/blog',
  'donations': '/donations',
  'tickets': '/tickets',
  'content.home': '/content/home',
  'content.rules': '/content/rules',
  'content.privacy': '/content/privacy',
  'content.terms': '/content/terms',
  'content.footer': '/content/footer',
}

export function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await signIn.email({
        email,
        password,
      })

      if (result.error) {
        setError(result.error.message || 'Ошибка авторизации')
        setLoading(false)
        return
      }

      // Check if 2FA is required
      if ((result.data as any)?.twoFactorRedirect) {
        navigate('/two-factor?flow=login')
        return
      }

      // Fetch user permissions to determine accessible routes
      const permissionsRes = await fetch(`${API_URL}/session/admin/permissions`, {
        credentials: 'include',
      })

      if (!permissionsRes.ok) {
        // Check if email not verified
        if (permissionsRes.status === 403) {
          const errorData = await permissionsRes.json().catch(() => ({}))
          if (errorData.message === 'EMAIL_NOT_VERIFIED') {
            navigate('/verify-email')
            return
          }
        }
        setError('Доступ запрещён. У вас нет прав для входа в админ-панель.')
        setLoading(false)
        return
      }

      const permissions = await permissionsRes.json()

      // Check if user has access (roleLevel > 1)
      if (permissions.roleLevel <= 1) {
        setError('Доступ запрещён. У вас нет прав для входа в админ-панель.')
        setLoading(false)
        return
      }

      // Admin has access to everything
      if (permissions.isAdmin) {
        navigate('/dashboard')
        return
      }

      // Find first accessible section
      const accessibleSection = Object.keys(SECTION_ROUTES).find(section =>
        permissions.permissions.some((p: string) => p.startsWith(`${section}.`))
      )

      if (accessibleSection) {
        navigate(SECTION_ROUTES[accessibleSection])
      } else {
        // Fallback to settings if no sections are accessible
        navigate('/settings')
      }
    } catch (err) {
      setError('Произошла ошибка при авторизации')
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
          <Lock className="h-6 w-6 text-primary" />
        </div>
        <CardTitle className="text-2xl">Вход в админ-панель</CardTitle>
        <CardDescription>
          Введите email и пароль для входа
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Пароль</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                onClick={() => setShowPassword(!showPassword)}
                disabled={loading}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <Eye className="h-4 w-4 text-muted-foreground" />
                )}
              </Button>
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Вход...
              </>
            ) : (
              'Войти'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

