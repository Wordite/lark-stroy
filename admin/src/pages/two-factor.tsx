import { useState, useEffect, useRef } from 'react'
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
import { Mail } from 'lucide-react'

export function TwoFactorPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sendingOtp, setSendingOtp] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const hasSentRef = useRef(false)

  // Check if we came from login with 2FA requirement
  const isLoginFlow = searchParams.get('flow') === 'login'

  useEffect(() => {
    // Auto-send OTP once when page loads for login flow
    if (isLoginFlow && !hasSentRef.current) {
      hasSentRef.current = true
      handleSendOtp()
    }
  }, [])

  const handleSendOtp = async () => {
    setSendingOtp(true)
    setError('')
    try {
      const result = await authClient.twoFactor.sendOtp()
      if (result.error) {
        setError(result.error.message || 'Ошибка отправки кода')
      } else {
        setOtpSent(true)
      }
    } catch (err) {
      setError('Ошибка отправки кода на email')
    } finally {
      setSendingOtp(false)
    }
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await authClient.twoFactor.verifyOtp({ code })
      if (result.error) {
        setError(result.error.message || 'Неверный код')
        setLoading(false)
        return
      }

      navigate('/dashboard')
    } catch (err) {
      setError('Произошла ошибка при проверке кода')
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
          <Mail className="h-6 w-6 text-primary" />
        </div>
        <CardTitle className="text-2xl">Подтверждение входа</CardTitle>
        <CardDescription>
          {otpSent
            ? 'Код отправлен на вашу почту'
            : 'Мы отправим код подтверждения на вашу почту'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleVerify} className="space-y-4">
          {error && (
            <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
              {error}
            </div>
          )}

          {!otpSent ? (
            <Button
              type="button"
              className="w-full"
              onClick={handleSendOtp}
              disabled={sendingOtp}
            >
              {sendingOtp ? 'Отправка...' : 'Отправить код на email'}
            </Button>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="code">Код из письма</Label>
                <Input
                  id="code"
                  type="text"
                  inputMode="numeric"
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  disabled={loading}
                  className="text-center text-2xl tracking-widest"
                  maxLength={6}
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading || code.length !== 6}>
                {loading ? 'Проверка...' : 'Подтвердить'}
              </Button>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleSendOtp}
                disabled={sendingOtp}
              >
                {sendingOtp ? 'Отправка...' : 'Отправить код повторно'}
              </Button>
            </>
          )}

          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={() => navigate('/login')}
          >
            Назад к входу
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
