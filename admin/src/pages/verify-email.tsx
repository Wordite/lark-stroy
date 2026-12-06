import { useState } from 'react'
import { useNavigate } from 'react-router'
import { authClient, useSession, signOut } from '@/shared/api/auth'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Mail, Loader2, Check, AlertCircle, LogOut } from 'lucide-react'

export function VerifyEmailPage() {
  const navigate = useNavigate()
  const { data: session, refetch } = useSession()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleResendEmail = async () => {
    if (!session?.user?.email) {
      setError('Email не найден')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const result = await authClient.sendVerificationEmail({
        email: session.user.email,
        callbackURL: window.location.origin + '/',
      })

      if (result.error) {
        if (result.error.message?.includes('TOO_MANY_REQUESTS') || result.error.status === 429) {
          setError('Слишком много запросов. Подождите 5 минут.')
        } else {
          setError(result.error.message || 'Ошибка отправки письма')
        }
        return
      }

      setSuccess('Письмо отправлено! Проверьте почту и перейдите по ссылке.')
    } catch (err: any) {
      if (err?.status === 429) {
        setError('Слишком много запросов. Подождите 5 минут.')
      } else {
        setError(err?.message || 'Ошибка при отправке письма')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleCheckVerification = async () => {
    setLoading(true)
    await refetch()

    const emailVerified = (session?.user as any)?.emailVerified
    if (emailVerified) {
      navigate('/')
    } else {
      setError('Email ещё не подтверждён')
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-yellow-500/10 flex items-center justify-center mb-4">
            <Mail className="h-8 w-8 text-yellow-500" />
          </div>
          <CardTitle className="text-2xl">Подтвердите email</CardTitle>
          <CardDescription className="text-base">
            Для доступа к админ-панели необходимо подтвердить адрес электронной почты
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md flex items-center gap-2">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 text-sm text-green-600 bg-green-500/10 rounded-md flex items-center gap-2">
              <Check className="h-4 w-4 flex-shrink-0" />
              {success}
            </div>
          )}

          <div className="p-4 bg-muted/50 rounded-lg space-y-2">
            <p className="text-sm font-medium">Ваш email:</p>
            <p className="text-sm text-muted-foreground">{session?.user?.email}</p>
          </div>

          <div className="space-y-3">
            <Button
              className="w-full"
              onClick={handleResendEmail}
              disabled={loading}
            >
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Отправить письмо повторно
            </Button>

            <Button
              variant="outline"
              className="w-full"
              onClick={handleCheckVerification}
              disabled={loading}
            >
              Я подтвердил email
            </Button>

            <Button
              variant="ghost"
              className="w-full text-muted-foreground"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Выйти
            </Button>
          </div>

          <p className="text-xs text-center text-muted-foreground">
            Не получили письмо? Проверьте папку «Спам» или запросите повторную отправку.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
