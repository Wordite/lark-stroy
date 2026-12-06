import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { authClient } from '@/shared/api/auth'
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
import { Key, Loader2, Check, AlertCircle } from 'lucide-react'

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (!token) {
      setError('Ссылка недействительна или истекла')
    }
  }, [token])

  const handleResetPassword = async () => {
    if (!token) {
      setError('Токен не найден')
      return
    }

    if (!newPassword || !confirmPassword) {
      setError('Заполните все поля')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Пароли не совпадают')
      return
    }

    if (newPassword.length < 8) {
      setError('Пароль должен быть не менее 8 символов')
      return
    }

    setLoading(true)
    setError('')

    try {
      const result = await authClient.resetPassword({
        token,
        newPassword,
      })

      if (result.error) {
        if (result.error.message?.includes('expired') || result.error.message?.includes('invalid')) {
          setError('Ссылка истекла или недействительна. Запросите новую.')
        } else {
          setError(result.error.message || 'Ошибка сброса пароля')
        }
        return
      }

      setSuccess(true)
    } catch (err: any) {
      setError(err?.message || 'Ошибка при сбросе пароля')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
              <Check className="h-8 w-8 text-green-500" />
            </div>
            <CardTitle className="text-2xl">Пароль изменён</CardTitle>
            <CardDescription className="text-base">
              Ваш пароль успешно изменён. Теперь вы можете войти с новым паролем.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" onClick={() => navigate('/login')}>
              Перейти к входу
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <Key className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl">Сброс пароля</CardTitle>
          <CardDescription className="text-base">
            Введите новый пароль для вашего аккаунта
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md flex items-center gap-2">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {!token ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground text-center">
                Если вам нужно сбросить пароль, запросите новую ссылку в настройках аккаунта или на странице входа.
              </p>
              <Button className="w-full" onClick={() => navigate('/login')}>
                Перейти к входу
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">Новый пароль</Label>
                <Input
                  id="new-password"
                  type="password"
                  placeholder="Минимум 8 символов"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-password">Подтвердите пароль</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  placeholder="Повторите новый пароль"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleResetPassword()}
                />
              </div>

              <Button
                className="w-full"
                onClick={handleResetPassword}
                disabled={loading || !newPassword || !confirmPassword}
              >
                {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Сбросить пароль
              </Button>

              <Button
                variant="ghost"
                className="w-full"
                onClick={() => navigate('/login')}
              >
                Назад к входу
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
