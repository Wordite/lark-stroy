import { useState } from 'react'
import { authClient, useSession } from '@/shared/api/auth'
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
import { Shield, Mail, Check, Key, Loader2, AlertCircle } from 'lucide-react'

export function SettingsPage() {
  const { data: session, refetch } = useSession()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [password, setPassword] = useState('')
  const [step, setStep] = useState<'idle' | 'enable-confirm' | 'disable-confirm'>('idle')

  // Password reset state
  const [passwordResetLoading, setPasswordResetLoading] = useState(false)
  const [passwordResetError, setPasswordResetError] = useState('')
  const [passwordResetSuccess, setPasswordResetSuccess] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [showPasswordReset, setShowPasswordReset] = useState(false)

  const twoFactorEnabled = (session?.user as any)?.twoFactorEnabled

  const handleStartEnable = () => {
    setStep('enable-confirm')
    setError('')
    setSuccess('')
    setPassword('')
  }

  const handleEnable2FA = async () => {
    if (!password) {
      setError('Введите пароль')
      return
    }
    
    setLoading(true)
    setError('')
    try {
      const result = await authClient.twoFactor.enable({
        password,
      })
      
      if (result.error) {
        setError(result.error.message || 'Ошибка включения 2FA')
        setLoading(false)
        return
      }

      setSuccess('2FA успешно включена! Теперь при входе код будет отправляться на вашу почту.')
      setStep('idle')
      setPassword('')
      refetch()
    } catch (err) {
      setError('Ошибка при включении 2FA')
    } finally {
      setLoading(false)
    }
  }

  const handleStartDisable = () => {
    setStep('disable-confirm')
    setError('')
    setSuccess('')
    setPassword('')
  }

  const handleDisable2FA = async () => {
    if (!password) {
      setError('Введите пароль')
      return
    }
    
    setLoading(true)
    setError('')
    try {
      const result = await authClient.twoFactor.disable({
        password,
      })
      if (result.error) {
        setError(result.error.message || 'Ошибка отключения 2FA')
        setLoading(false)
        return
      }
      setSuccess('2FA отключена')
      setStep('idle')
      setPassword('')
      refetch()
    } catch (err) {
      setError('Ошибка при отключении 2FA')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setStep('idle')
    setPassword('')
    setError('')
    setSuccess('')
  }

  const emailVerified = (session?.user as any)?.emailVerified

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setPasswordResetError('Заполните все поля')
      return
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordResetError('Пароли не совпадают')
      return
    }

    if (newPassword.length < 8) {
      setPasswordResetError('Пароль должен быть не менее 8 символов')
      return
    }

    setPasswordResetLoading(true)
    setPasswordResetError('')
    setPasswordResetSuccess('')

    try {
      const result = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      })

      if (result.error) {
        setPasswordResetError(result.error.message || 'Ошибка смены пароля')
        return
      }

      setPasswordResetSuccess('Пароль успешно изменён')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmNewPassword('')
      setShowPasswordReset(false)
    } catch (err: any) {
      setPasswordResetError(err?.message || 'Ошибка при смене пароля')
    } finally {
      setPasswordResetLoading(false)
    }
  }

  const handleSendResetEmail = async () => {
    if (!emailVerified) {
      setPasswordResetError('Сначала подтвердите email')
      return
    }

    setPasswordResetLoading(true)
    setPasswordResetError('')
    setPasswordResetSuccess('')

    try {
      const result = await authClient.requestPasswordReset({
        email: session?.user?.email || '',
        redirectTo: `${window.location.origin}/reset-password`,
      })

      if (result.error) {
        setPasswordResetError(result.error.message || 'Ошибка отправки письма')
        return
      }

      setPasswordResetSuccess('Письмо для сброса пароля отправлено на вашу почту')
    } catch (err: any) {
      setPasswordResetError(err?.message || 'Ошибка при отправке письма')
    } finally {
      setPasswordResetLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Настройки</h1>
        <p className="text-muted-foreground">
          Управление аккаунтом и безопасностью
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            <CardTitle>Двухфакторная аутентификация</CardTitle>
          </div>
          <CardDescription>
            Дополнительная защита при входе через код на email
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 text-sm text-green-600 bg-green-500/10 rounded-md flex items-center gap-2">
              <Check className="h-4 w-4" />
              {success}
            </div>
          )}

          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">Email OTP</p>
                <p className="text-sm text-muted-foreground">
                  Код подтверждения на {session?.user?.email}
                </p>
              </div>
            </div>
            <div className={`px-2 py-1 rounded text-xs font-medium ${
              twoFactorEnabled 
                ? 'bg-green-500/10 text-green-600' 
                : 'bg-muted text-muted-foreground'
            }`}>
              {twoFactorEnabled ? 'Включено' : 'Отключено'}
            </div>
          </div>

          {step === 'enable-confirm' && (
            <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
              <p className="text-sm font-medium">Включение 2FA</p>
              <p className="text-sm text-muted-foreground">
                После включения при каждом входе на вашу почту будет отправляться код подтверждения.
              </p>
              <div className="space-y-2">
                <Label htmlFor="password">Подтвердите паролем</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Введите пароль"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && password && handleEnable2FA()}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={handleEnable2FA}
                  disabled={loading || !password}
                >
                  {loading ? 'Включение...' : 'Включить 2FA'}
                </Button>
                <Button variant="outline" onClick={handleCancel}>
                  Отмена
                </Button>
              </div>
            </div>
          )}

          {step === 'disable-confirm' && (
            <div className="space-y-4 p-4 border rounded-lg bg-destructive/5">
              <p className="text-sm font-medium text-destructive">Отключение 2FA</p>
              <p className="text-sm text-muted-foreground">
                Для отключения двухфакторной аутентификации введите пароль
              </p>
              <div className="space-y-2">
                <Label htmlFor="disable-password">Пароль</Label>
                <Input
                  id="disable-password"
                  type="password"
                  placeholder="Введите пароль"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="destructive"
                  onClick={handleDisable2FA}
                  disabled={loading || !password}
                >
                  {loading ? 'Отключение...' : 'Отключить 2FA'}
                </Button>
                <Button variant="outline" onClick={handleCancel}>
                  Отмена
                </Button>
              </div>
            </div>
          )}

          {step === 'idle' && (
            <Button
              onClick={twoFactorEnabled ? handleStartDisable : handleStartEnable}
              variant={twoFactorEnabled ? 'outline' : 'default'}
              disabled={loading}
            >
              {loading 
                ? 'Загрузка...' 
                : twoFactorEnabled 
                  ? 'Отключить 2FA' 
                  : 'Включить 2FA'}
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Информация об аккаунте</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between py-2 border-b">
            <span className="text-muted-foreground">Email</span>
            <div className="flex items-center gap-2">
              <span>{session?.user?.email}</span>
              {emailVerified ? (
                <span className="text-xs bg-green-500/10 text-green-600 px-2 py-0.5 rounded">Подтверждён</span>
              ) : (
                <span className="text-xs bg-yellow-500/10 text-yellow-600 px-2 py-0.5 rounded">Не подтверждён</span>
              )}
            </div>
          </div>
          <div className="flex justify-between py-2 border-b">
            <span className="text-muted-foreground">Имя</span>
            <span>{session?.user?.name}</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-muted-foreground">Роль</span>
            <span className="capitalize">{(session?.user as any)?.role || 'user'}</span>
          </div>
        </CardContent>
      </Card>

      {/* Password Change Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            <CardTitle>Смена пароля</CardTitle>
          </div>
          <CardDescription>
            Измените пароль вашего аккаунта
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {passwordResetError && (
            <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              {passwordResetError}
            </div>
          )}
          {passwordResetSuccess && (
            <div className="p-3 text-sm text-green-600 bg-green-500/10 rounded-md flex items-center gap-2">
              <Check className="h-4 w-4" />
              {passwordResetSuccess}
            </div>
          )}

          {!showPasswordReset ? (
            <div className="flex flex-col sm:flex-row gap-3">
              <Button onClick={() => setShowPasswordReset(true)}>
                Сменить пароль
              </Button>
              <Button
                variant="outline"
                onClick={handleSendResetEmail}
                disabled={passwordResetLoading || !emailVerified}
              >
                {passwordResetLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Сбросить по email
              </Button>
              {!emailVerified && (
                <p className="text-xs text-muted-foreground self-center">
                  Для сброса по email необходимо подтвердить почту
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
              <div className="space-y-2">
                <Label htmlFor="current-password">Текущий пароль</Label>
                <Input
                  id="current-password"
                  type="password"
                  placeholder="Введите текущий пароль"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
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
                <Label htmlFor="confirm-password">Подтвердите новый пароль</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  placeholder="Повторите новый пароль"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={handleChangePassword}
                  disabled={passwordResetLoading || !currentPassword || !newPassword || !confirmNewPassword}
                >
                  {passwordResetLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Сменить пароль
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowPasswordReset(false)
                    setCurrentPassword('')
                    setNewPassword('')
                    setConfirmNewPassword('')
                    setPasswordResetError('')
                  }}
                >
                  Отмена
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
