import { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogHeader,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

type Variant = 'default' | 'destructive'

interface ConfirmOptions {
  title?: string
  message?: string
  confirmText?: string
  cancelText?: string
  variant?: Variant
}

interface ConfirmState extends Required<ConfirmOptions> {
  open: boolean
}

const DEFAULT: ConfirmState = {
  open: false,
  title: 'Подтвердите действие',
  message: '',
  confirmText: 'Удалить',
  cancelText: 'Отмена',
  variant: 'destructive',
}

let state: ConfirmState = { ...DEFAULT }
let listeners: Array<(s: ConfirmState) => void> = []
let resolveFn: ((value: boolean) => void) | null = null

function emit() {
  listeners.forEach((fn) => fn(state))
}

export function confirmDialog(opts: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (resolveFn) resolveFn(false)
    resolveFn = resolve
    state = {
      open: true,
      title: opts.title ?? DEFAULT.title,
      message: opts.message ?? '',
      confirmText: opts.confirmText ?? DEFAULT.confirmText,
      cancelText: opts.cancelText ?? DEFAULT.cancelText,
      variant: opts.variant ?? DEFAULT.variant,
    }
    emit()
  })
}

function settle(value: boolean) {
  state = { ...state, open: false }
  emit()
  const fn = resolveFn
  resolveFn = null
  fn?.(value)
}

export function ConfirmHost() {
  const [s, setS] = useState<ConfirmState>(state)

  useEffect(() => {
    const fn = (next: ConfirmState) => setS(next)
    listeners.push(fn)
    return () => {
      listeners = listeners.filter((l) => l !== fn)
    }
  }, [])

  return (
    <Dialog
      open={s.open}
      onOpenChange={(o) => {
        if (!o) settle(false)
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-start gap-3">
            {s.variant === 'destructive' && (
              <div className="shrink-0 h-10 w-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
                <AlertTriangle className="h-5 w-5" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <DialogTitle>{s.title}</DialogTitle>
              {s.message && (
                <DialogDescription className="mt-1.5">{s.message}</DialogDescription>
              )}
            </div>
          </div>
        </DialogHeader>
        <DialogFooter className="mt-4">
          <Button variant="ghost" onClick={() => settle(false)}>
            {s.cancelText}
          </Button>
          <Button variant={s.variant} onClick={() => settle(true)}>
            {s.confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
