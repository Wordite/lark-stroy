import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { confirmDialog } from '@/components/ui/confirm-dialog'
import { api } from '@/shared/api/client'
import type { Paginated } from '@/entities/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Plus, Pencil, Trash2, Sparkles, Copy, Eye, EyeOff } from 'lucide-react'

interface AdminUser {
  id: string
  email: string
  name: string
  emailVerified: boolean
  banned: boolean
  banReason: string | null
  roleId: string | null
  roleData: { id: string; name: string; level: number } | null
  createdAt: string
  lastActivityAt?: string
}

interface Role { id: string; name: string; level: number; description?: string | null }

export function UsersPage() {
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [adminsOnly, setAdminsOnly] = useState(true)

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, search, adminsOnly],
    queryFn: () => {
      const qs = new URLSearchParams({ page: String(page), limit: '20', adminsOnly: String(adminsOnly) })
      if (search) qs.set('search', search)
      return api.get<Paginated<AdminUser> & { users: AdminUser[]; pagination: any }>(`/admin/users?${qs.toString()}`)
        .then((r: any) => ({ items: r.users as AdminUser[], pagination: r.pagination }))
    },
  })

  const { data: roles = [] } = useQuery({
    queryKey: ['roles'],
    queryFn: () => api.get<Role[]>('/roles'),
  })

  const create = useMutation({
    mutationFn: (body: { email: string; name?: string; password?: string; roleId?: string }) =>
      api.post('/admin/users', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
  const update = useMutation({
    mutationFn: ({ id, ...body }: { id: string; name?: string; roleId?: string; banned?: boolean; banReason?: string }) =>
      api.put(`/admin/users/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
  const remove = useMutation({
    mutationFn: (id: string) => api.del(`/admin/users/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })

  const [open, setOpen] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const generatePassword = () => {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
    const bytes = new Uint32Array(14)
    crypto.getRandomValues(bytes)
    let pwd = ''
    for (let i = 0; i < bytes.length; i++) pwd += charset[bytes[i] % charset.length]
    setForm((f) => ({ ...f, password: pwd }))
    setShowPassword(true)
    toast.success('Пароль сгенерирован — не забудьте сохранить')
  }

  const copyPassword = async () => {
    if (!form.password) return
    try {
      await navigator.clipboard.writeText(form.password)
      toast.success('Пароль скопирован')
    } catch {
      toast.error('Не удалось скопировать')
    }
  }
  const [form, setForm] = useState<{
    id?: string
    email: string
    name: string
    password: string
    roleId: string
    banned: boolean
    banReason: string
  }>({ email: '', name: '', password: '', roleId: '', banned: false, banReason: '' })

  const startCreate = () => {
    setForm({ email: '', name: '', password: '', roleId: roles[0]?.id ?? '', banned: false, banReason: '' })
    setOpen(true)
  }
  const startEdit = (u: AdminUser) => {
    setForm({
      id: u.id, email: u.email, name: u.name, password: '',
      roleId: u.roleId ?? '', banned: u.banned, banReason: u.banReason ?? '',
    })
    setOpen(true)
  }
  const submit = async () => {
    try {
      if (form.id) {
        await update.mutateAsync({
          id: form.id, name: form.name, roleId: form.roleId,
          banned: form.banned, banReason: form.banReason,
        })
      } else {
        await create.mutateAsync({
          email: form.email, name: form.name || undefined,
          password: form.password || undefined, roleId: form.roleId || undefined,
        })
      }
      toast.success('Сохранено')
      setOpen(false)
    } catch (e) { toast.error((e as Error).message) }
  }
  const onDelete = async (id: string) => {
    if (!(await confirmDialog({ title: 'Удалить пользователя?' }))) return
    await remove.mutateAsync(id)
    toast.success('Удалено')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Пользователи</h1>
        <Button onClick={startCreate}><Plus className="h-4 w-4 mr-2" /> Создать</Button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <Label>Поиск</Label>
          <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Имя или email" className="w-64" />
        </div>
        <div className="flex items-center gap-2">
          <Switch checked={adminsOnly} onCheckedChange={(v) => { setAdminsOnly(v); setPage(1) }} />
          <Label>Только администраторы</Label>
        </div>
      </div>

      {isLoading ? <p>Загрузка...</p> : (
        <div className="rounded-lg border bg-card divide-y">
          {(data?.items ?? []).length === 0 && <div className="p-3 text-sm text-muted-foreground">Нет пользователей</div>}
          {(data?.items ?? []).map((u) => (
            <div key={u.id} className="flex items-center gap-3 p-3">
              <div className="flex-1 min-w-0">
                <div className="font-medium">{u.name} {u.banned && <span className="text-xs text-destructive ml-2">(забанен)</span>}</div>
                <div className="text-xs text-muted-foreground">{u.email} · роль: {u.roleData?.name ?? '—'}</div>
              </div>
              <Button size="sm" variant="outline" onClick={() => startEdit(u)}><Pencil className="h-3 w-3" /></Button>
              <Button size="sm" variant="destructive" onClick={() => onDelete(u.id)}><Trash2 className="h-3 w-3" /></Button>
            </div>
          ))}
        </div>
      )}

      {data && data.pagination.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Назад</Button>
          <span className="self-center">{page} / {data.pagination.totalPages}</span>
          <Button variant="outline" disabled={page >= data.pagination.totalPages} onClick={() => setPage(page + 1)}>Вперёд</Button>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="!max-w-[600px]">
          <DialogHeader><DialogTitle>{form.id ? 'Редактирование пользователя' : 'Новый пользователь'}</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            {!form.id && (
              <>
                <div>
                  <Label>Email *</Label>
                  <Input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Пароль</Label>
                  <p className="text-xs text-muted-foreground -mt-1 mb-1.5">
                    Сохраните пароль в надёжное место — позже посмотреть его не получится, можно будет только сбросить.
                  </p>
                  <div className="flex gap-1.5">
                    <div className="flex-1 relative">
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        placeholder="мин. 8 символов"
                        className="font-mono pr-9"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        title={showPassword ? 'Скрыть' : 'Показать'}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                      >
                        {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={generatePassword}
                      title="Сгенерировать пароль"
                    >
                      <Sparkles className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={copyPassword}
                      disabled={!form.password}
                      title="Скопировать"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </>
            )}
            <div><Label>Имя</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div>
              <Label>Роль</Label>
              <Select value={form.roleId} onValueChange={(v) => setForm({ ...form, roleId: v })}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {roles.map((r) => <SelectItem key={r.id} value={r.id}>{r.name} (lvl {r.level})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {form.id && (
              <>
                <div className="flex items-center gap-2">
                  <Switch checked={form.banned} onCheckedChange={(v) => setForm({ ...form, banned: v })} />
                  <Label>Забанен</Label>
                </div>
                {form.banned && <div><Label>Причина бана</Label><Input value={form.banReason} onChange={(e) => setForm({ ...form, banReason: e.target.value })} /></div>}
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
            <Button onClick={submit} disabled={!form.email && !form.id}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
