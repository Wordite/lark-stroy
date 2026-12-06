import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { confirmDialog } from '@/components/ui/confirm-dialog'
import { api } from '@/shared/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Plus, Pencil, Trash2, Shield, Users, Key, Lock } from 'lucide-react'

interface Role {
  id: string
  name: string
  description: string | null
  level: number
  isSystem: boolean
  permissions: { permission: { id: string; code: string; name: string; section: string } }[]
  _count?: { users: number }
}

interface Permission {
  id: string
  code: string
  section: string
  action: string
  name: string
}

export function RolesPage() {
  const qc = useQueryClient()
  const { data: roles = [], isLoading } = useQuery({
    queryKey: ['roles'],
    queryFn: () => api.get<Role[]>('/roles'),
  })
  const { data: permsData } = useQuery({
    queryKey: ['roles', 'permissions'],
    queryFn: () => api.get<{ permissions: Permission[]; grouped: Record<string, Permission[]> }>('/roles/meta/permissions'),
  })

  const create = useMutation({
    mutationFn: (body: any) => api.post('/roles', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['roles'] }),
  })
  const update = useMutation({
    mutationFn: ({ id, ...body }: any) => api.put(`/roles/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['roles'] }),
  })
  const remove = useMutation({
    mutationFn: (id: string) => api.del(`/roles/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['roles'] }),
  })

  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<{
    id?: string
    name: string
    description: string
    level: number
    permissions: string[]
  }>({ name: '', description: '', level: 5, permissions: [] })

  const startCreate = () => { setForm({ name: '', description: '', level: 5, permissions: [] }); setOpen(true) }
  const startEdit = (r: Role) => {
    setForm({
      id: r.id, name: r.name, description: r.description ?? '', level: r.level,
      permissions: r.permissions.map((p) => p.permission.code),
    })
    setOpen(true)
  }
  const submit = async () => {
    try {
      const payload = {
        name: form.name.trim(), description: form.description || undefined,
        level: form.level, permissions: form.permissions,
      }
      if (form.id) await update.mutateAsync({ id: form.id, ...payload })
      else await create.mutateAsync(payload)
      toast.success('Сохранено')
      setOpen(false)
    } catch (e) { toast.error((e as Error).message) }
  }

  const togglePerm = (code: string) => {
    setForm({
      ...form,
      permissions: form.permissions.includes(code)
        ? form.permissions.filter((c) => c !== code)
        : [...form.permissions, code],
    })
  }

  const grouped = permsData?.grouped ?? {}
  const sections = Object.keys(grouped)

  const totalPerms = permsData?.permissions.length ?? 0
  const allSelected = sections.length > 0 && sections.every((s) => grouped[s].every((p) => form.permissions.includes(p.code)))
  const toggleAll = () => {
    if (allSelected) setForm({ ...form, permissions: [] })
    else setForm({ ...form, permissions: (permsData?.permissions ?? []).map((p) => p.code) })
  }
  const toggleSection = (section: string) => {
    const codes = grouped[section].map((p) => p.code)
    const allSet = codes.every((c) => form.permissions.includes(c))
    if (allSet) {
      setForm({ ...form, permissions: form.permissions.filter((c) => !codes.includes(c)) })
    } else {
      setForm({ ...form, permissions: Array.from(new Set([...form.permissions, ...codes])) })
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Роли</h1>
          <p className="text-sm text-muted-foreground mt-1">Группы прав доступа для пользователей админки.</p>
        </div>
        <Button onClick={startCreate}><Plus className="h-4 w-4 mr-2" /> Создать роль</Button>
      </div>

      {isLoading ? <p>Загрузка...</p> : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {roles.map((r) => (
            <div
              key={r.id}
              className={`rounded-xl border bg-card p-4 flex flex-col transition-all ${
                r.isSystem ? 'ring-1 ring-amber-500/20' : 'hover:border-primary/40'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${
                  r.isSystem ? 'bg-amber-500/10 text-amber-500' : 'bg-primary/10 text-primary'
                }`}>
                  {r.isSystem ? <Lock className="h-5 w-5" /> : <Shield className="h-5 w-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold truncate">{r.name}</span>
                    {r.isSystem && (
                      <span className="text-[10px] uppercase font-medium px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500">
                        system
                      </span>
                    )}
                  </div>
                  {r.description && (
                    <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{r.description}</div>
                  )}
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Shield className="h-3 w-3" /> уровень <b className="text-foreground">{r.level}</b>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Key className="h-3 w-3" /> прав <b className="text-foreground">{r.permissions.length}</b>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3 w-3" /> польз. <b className="text-foreground">{r._count?.users ?? 0}</b>
                </span>
              </div>

              <div className="mt-4 flex gap-2">
                <Button size="sm" variant="outline" disabled={r.isSystem} onClick={() => startEdit(r)}>
                  <Pencil className="h-3 w-3 mr-1" /> Изменить
                </Button>
                <Button size="sm" variant="destructive" disabled={r.isSystem} onClick={async () => {
                  if (!(await confirmDialog({ title: 'Удалить роль?', message: 'Все пользователи будут переведены в «user».' }))) return
                  await remove.mutateAsync(r.id)
                  toast.success('Удалено')
                }}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="!max-w-3xl max-h-[90vh] overflow-y-auto p-0 gap-0">
          <DialogHeader className="px-6 py-4 border-b sticky top-0 bg-card z-10">
            <DialogTitle className="text-xl">{form.id ? 'Редактирование роли' : 'Новая роль'}</DialogTitle>
          </DialogHeader>
          <div className="p-6 space-y-5">
            <section className="rounded-lg border bg-background p-4 space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Основное</h3>
              <div>
                <Label>Название *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <Label>Описание</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  placeholder="Кому эта роль предназначена и зачем."
                />
              </div>
              <div className="w-32">
                <Label>Уровень (2–9)</Label>
                <Input
                  type="number"
                  min={2}
                  max={9}
                  value={form.level}
                  onChange={(e) => setForm({ ...form, level: Number(e.target.value) })}
                />
              </div>
            </section>

            <section className="rounded-lg border bg-background overflow-hidden">
              <div className="px-4 py-3 border-b bg-muted/30 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                    <Key className="h-4 w-4" /> Права доступа
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Выбрано: <b className="text-foreground">{form.permissions.length}</b> / {totalPerms}
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={toggleAll}>
                  {allSelected ? 'Снять все' : 'Выбрать все'}
                </Button>
              </div>

              <div className="divide-y">
                {sections.map((section) => {
                  const codes = grouped[section].map((p) => p.code)
                  const sectionSelected = codes.filter((c) => form.permissions.includes(c)).length
                  const allSectionSelected = sectionSelected === codes.length
                  return (
                    <div key={section} className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="font-semibold text-sm capitalize flex items-center gap-2">
                          {section}
                          <span className="text-[10px] font-normal px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                            {sectionSelected}/{codes.length}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleSection(section)}
                          className="text-xs text-primary hover:underline"
                        >
                          {allSectionSelected ? 'снять секцию' : 'выбрать секцию'}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-1.5 gap-x-3">
                        {grouped[section].map((p) => (
                          <label
                            key={p.id}
                            className="flex items-center gap-2 text-sm cursor-pointer rounded-md p-1.5 hover:bg-muted/40 transition-colors"
                          >
                            <Checkbox
                              checked={form.permissions.includes(p.code)}
                              onCheckedChange={() => togglePerm(p.code)}
                            />
                            <span className="flex-1">{p.name}</span>
                            <span className="text-[10px] text-muted-foreground font-mono">{p.code}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          </div>
          <DialogFooter className="px-6 py-4 border-t sticky bottom-0 bg-card">
            <Button variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
            <Button onClick={submit} disabled={!form.name.trim()}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
