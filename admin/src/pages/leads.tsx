import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { confirmDialog } from '@/components/ui/confirm-dialog'
import {
  useLeads, useUpdateLead, useDeleteLead,
  useLeadNotes, useAddLeadNote, useDeleteLeadNote,
  useLeadsByPhone,
  useBlacklist, useAddBlacklist, useRemoveBlacklist,
  useNotificationSettings, useUpdateNotificationSettings, useNotificationCandidates,
  type LeadWithMeta, type LeadNote, type LeadNotificationSettings,
} from '@/entities/lead/api'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import type { LeadStatus } from '@/entities/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { usePermissions } from '@/contexts/PermissionContext'
import {
  Trash2, UserCheck, CheckCircle2, MessageSquare, History, Ban, Plus,
  ChevronDown, ChevronRight, Phone, ShieldOff, Settings, Mail,
} from 'lucide-react'

const STATUS_LABEL: Record<LeadStatus, string> = {
  new: 'Новая',
  in_progress: 'В работе',
  done: 'Готово',
  archived: 'Архив',
}

const STATUS_COLOR: Record<LeadStatus, string> = {
  new: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
  in_progress: 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400',
  done: 'bg-green-500/10 text-green-600 dark:text-green-400',
  archived: 'bg-muted text-muted-foreground',
}

type Tab = 'active' | 'mine' | 'blacklist'

export function LeadsPage() {
  const [tab, setTab] = useState<Tab>('active')
  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'all'>('all')
  const [page, setPage] = useState(1)
  const { permissions } = usePermissions()
  const myUserId = permissions?.userId

  const { data, isLoading } = useLeads({
    status: statusFilter === 'all' ? undefined : statusFilter,
    page,
    limit: 30,
  })
  const update = useUpdateLead()
  const remove = useDeleteLead()

  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const toggle = (id: string) => {
    const next = new Set(expanded)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setExpanded(next)
  }

  const [historyPhone, setHistoryPhone] = useState<string | null>(null)
  const [blacklistDialog, setBlacklistDialog] = useState<{ phone: string; reason: string } | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const isSuperAdmin = (permissions?.roleLevel ?? 0) >= 10
  const addBlacklist = useAddBlacklist()

  const setStatus = async (l: LeadWithMeta, status: LeadStatus) => {
    try {
      await update.mutateAsync({ id: l.id, status })
      toast.success('Статус обновлён')
    } catch (e) { toast.error((e as Error).message) }
  }

  const takeMine = async (l: LeadWithMeta) => {
    if (!permissions?.userId) return
    try {
      await update.mutateAsync({ id: l.id, assignedToId: permissions.userId, status: 'in_progress' })
      toast.success('Взято в работу')
    } catch (e) { toast.error((e as Error).message) }
  }

  const banPhone = async () => {
    if (!blacklistDialog) return
    try {
      await addBlacklist.mutateAsync({ phone: blacklistDialog.phone, reason: blacklistDialog.reason || undefined })
      toast.success(`Номер ${blacklistDialog.phone} добавлен в чёрный список`)
      setBlacklistDialog(null)
    } catch (e) { toast.error((e as Error).message) }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Заявки</h1>
          <p className="text-sm text-muted-foreground mt-1">Управление лидами с заметками и чёрным списком номеров.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {isSuperAdmin && (
            <Button variant="outline" size="sm" onClick={() => setSettingsOpen(true)}>
              <Settings className="h-3.5 w-3.5 mr-1.5" /> Уведомления
            </Button>
          )}
          <div className="flex gap-1 rounded-md border p-1 bg-muted/40">
          {([
            { id: 'active', label: 'Все активные', icon: null },
            { id: 'mine', label: 'Мои в работе', icon: <UserCheck className="h-3.5 w-3.5" /> },
            { id: 'blacklist', label: 'Чёрный список', icon: <Ban className="h-3.5 w-3.5" /> },
          ] as { id: Tab; label: string; icon: any }[]).map((t) => {
            const active = tab === t.id
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded text-sm font-medium transition flex items-center gap-1.5 ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-card/60'
                }`}
              >
                {t.icon} {t.label}
              </button>
            )
          })}
          </div>
        </div>
      </div>

      {(tab === 'active' || tab === 'mine') && (
        <>
          {tab === 'active' && (
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <Label>Статус</Label>
                <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v as LeadStatus | 'all'); setPage(1) }}>
                  <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Все</SelectItem>
                    <SelectItem value="new">Новые</SelectItem>
                    <SelectItem value="in_progress">В работе</SelectItem>
                    <SelectItem value="done">Готово</SelectItem>
                    <SelectItem value="archived">Архив</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          {tab === 'mine' && (
            <p className="text-sm text-muted-foreground">
              Заявки, которые вы взяли в работу. Завершённые и архивные сюда не попадают.
            </p>
          )}

          {isLoading ? <p>Загрузка...</p> : (
            <div className="rounded-lg border bg-card divide-y">
              {(() => {
                const items = (data?.items ?? []).filter((l) => {
                  if (tab !== 'mine') return true
                  return l.assignedToId === myUserId && l.status !== 'done' && l.status !== 'archived'
                })
                if (items.length === 0) {
                  return (
                    <div className="p-4 text-sm text-muted-foreground text-center">
                      {tab === 'mine' ? 'Вы ещё не взяли заявки в работу.' : 'Нет заявок'}
                    </div>
                  )
                }
                return items.map((l) => {
                const isOpen = expanded.has(l.id)
                return (
                  <div key={l.id}>
                    <div className="p-4 grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-xs px-2 py-0.5 rounded ${STATUS_COLOR[l.status]}`}>
                            {STATUS_LABEL[l.status]}
                          </span>
                          <span className="font-semibold">{l.name}</span>
                          <a href={`tel:${l.phone}`} className="text-sm text-muted-foreground hover:underline inline-flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {l.phone}
                          </a>
                          {l.email && (
                            <a href={`mailto:${l.email}`} className="text-sm text-muted-foreground hover:underline">
                              {l.email}
                            </a>
                          )}
                          {(l._count?.notes ?? 0) > 0 && (
                            <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary inline-flex items-center gap-1">
                              <MessageSquare className="h-3 w-3" /> {l._count?.notes}
                            </span>
                          )}
                        </div>
                        {l.message && <p className="text-sm mt-2 whitespace-pre-wrap">{l.message}</p>}
                        <div className="text-xs text-muted-foreground mt-2 flex flex-wrap gap-3">
                          <span>{new Date(l.createdAt).toLocaleString('ru-RU')}</span>
                          {l.source && <span>Источник: {l.source}</span>}
                          {l.assignedTo && <span>Ответственный: {l.assignedTo.name}</span>}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 items-start">
                        {l.status === 'new' && (
                          <Button size="sm" variant="outline" onClick={() => takeMine(l)}>
                            <UserCheck className="h-3 w-3 mr-1" /> Взять
                          </Button>
                        )}
                        {l.status !== 'done' && (
                          <Button size="sm" variant="outline" onClick={() => setStatus(l, 'done')}>
                            <CheckCircle2 className="h-3 w-3 mr-1" /> Готово
                          </Button>
                        )}
                        <Select value={l.status} onValueChange={(v) => setStatus(l, v as LeadStatus)}>
                          <SelectTrigger className="w-36 h-8"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="new">Новая</SelectItem>
                            <SelectItem value="in_progress">В работе</SelectItem>
                            <SelectItem value="done">Готово</SelectItem>
                            <SelectItem value="archived">Архив</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setHistoryPhone(l.phone)}
                          title="История по этому номеру"
                        >
                          <History className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setBlacklistDialog({ phone: l.phone, reason: '' })}
                          title="В чёрный список"
                        >
                          <Ban className="h-3 w-3 text-destructive" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={async () => {
                            if (await confirmDialog({ title: 'Удалить заявку?' })) {
                              await remove.mutateAsync(l.id)
                              toast.success('Удалено')
                            }
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    <button
                      onClick={() => toggle(l.id)}
                      className="w-full px-4 py-2 text-xs flex items-center justify-center gap-1 text-muted-foreground hover:bg-muted/30 transition border-t"
                    >
                      {isOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                      Заметки {l._count?.notes ? `(${l._count.notes})` : ''}
                    </button>
                    {isOpen && <LeadNotesPanel leadId={l.id} />}
                  </div>
                )
              })
              })()}
            </div>
          )}

          {tab === 'active' && data && data.pagination.totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Назад</Button>
              <span className="self-center">{page} / {data.pagination.totalPages}</span>
              <Button variant="outline" disabled={page >= data.pagination.totalPages} onClick={() => setPage(page + 1)}>Вперёд</Button>
            </div>
          )}
        </>
      )}

      {tab === 'blacklist' && <BlacklistTab onShowHistory={(p) => setHistoryPhone(p)} />}

      <PhoneHistoryDialog phone={historyPhone} onClose={() => setHistoryPhone(null)} />

      {isSuperAdmin && (
        <NotificationSettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      )}

      <Dialog open={!!blacklistDialog} onOpenChange={(v) => !v && setBlacklistDialog(null)}>
        <DialogContent className="!max-w-md">
          <DialogHeader>
            <DialogTitle>Добавить в чёрный список</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Номер <b className="font-mono text-foreground">{blacklistDialog?.phone}</b> будет заблокирован.
              Новые заявки от него будут сохраняться, но скрыты в активном списке. Пользователю при этом
              будет показано подтверждение об отправке.
            </p>
            <div>
              <Label>Причина (опционально)</Label>
              <Textarea
                rows={3}
                value={blacklistDialog?.reason ?? ''}
                onChange={(e) =>
                  setBlacklistDialog((s) => (s ? { ...s, reason: e.target.value } : s))
                }
                placeholder="Почему этот номер заблокирован — для истории."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBlacklistDialog(null)}>Отмена</Button>
            <Button variant="destructive" onClick={banPhone}>
              <Ban className="h-4 w-4 mr-1.5" /> Заблокировать
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── Notes panel ────────────────────────────────────────────────────
function LeadNotesPanel({ leadId }: { leadId: string }) {
  const { data: notes = [], isLoading } = useLeadNotes(leadId)
  const add = useAddLeadNote()
  const remove = useDeleteLeadNote()
  const [body, setBody] = useState('')

  const submit = async () => {
    if (!body.trim()) return
    try {
      await add.mutateAsync({ leadId, body: body.trim() })
      setBody('')
      toast.success('Заметка добавлена')
    } catch (e) { toast.error((e as Error).message) }
  }

  return (
    <div className="bg-muted/30 p-4 space-y-3 border-t">
      <div className="flex gap-2">
        <Textarea
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Добавить заметку (видна всем админам)"
          className="bg-card"
        />
        <Button size="sm" onClick={submit} disabled={!body.trim() || add.isPending}>
          <Plus className="h-3.5 w-3.5 mr-1" /> Добавить
        </Button>
      </div>
      {isLoading ? (
        <p className="text-xs text-muted-foreground">Загрузка...</p>
      ) : notes.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-3">Заметок пока нет.</p>
      ) : (
        <div className="space-y-2">
          {notes.map((n) => (
            <NoteCard key={n.id} note={n} leadId={leadId} onDelete={(id) => remove.mutateAsync({ leadId, noteId: id })} />
          ))}
        </div>
      )}
    </div>
  )
}

function NoteCard({
  note,
  onDelete,
}: {
  note: LeadNote
  leadId: string
  onDelete: (id: string) => Promise<unknown>
}) {
  return (
    <div className="rounded-lg border bg-card p-3 group">
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="text-xs text-muted-foreground">
          <b className="text-foreground">{note.authorName}</b>
          {' · '}
          {new Date(note.createdAt).toLocaleString('ru-RU')}
        </div>
        <button
          onClick={async () => {
            if (await confirmDialog({ title: 'Удалить заметку?' })) {
              await onDelete(note.id)
              toast.success('Заметка удалена')
            }
          }}
          className="opacity-0 group-hover:opacity-100 transition text-destructive hover:bg-destructive/10 rounded p-1"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
      <p className="text-sm whitespace-pre-wrap">{note.body}</p>
    </div>
  )
}

// ── Phone history dialog ───────────────────────────────────────────
function PhoneHistoryDialog({
  phone,
  onClose,
}: {
  phone: string | null
  onClose: () => void
}) {
  const { data, isLoading } = useLeadsByPhone(phone)

  return (
    <Dialog open={!!phone} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="!max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="h-4 w-4" /> История по номеру {phone}
          </DialogTitle>
        </DialogHeader>
        {data?.blacklisted && (
          <div className="p-3 rounded-md bg-destructive/10 border border-destructive/30 text-sm">
            <div className="font-medium text-destructive flex items-center gap-1.5">
              <Ban className="h-3.5 w-3.5" /> Номер в чёрном списке
            </div>
            {data.blacklisted.reason && (
              <p className="text-xs text-muted-foreground mt-1">{data.blacklisted.reason}</p>
            )}
          </div>
        )}
        {isLoading ? (
          <p>Загрузка...</p>
        ) : !data?.items.length ? (
          <p className="text-sm text-muted-foreground">Нет заявок.</p>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Всего заявок с этого номера: <b className="text-foreground">{data.items.length}</b>
            </p>
            {data.items.map((l) => (
              <div key={l.id} className="rounded-lg border bg-card p-3 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-xs px-2 py-0.5 rounded ${STATUS_COLOR[l.status]}`}>{STATUS_LABEL[l.status]}</span>
                  <span className="font-medium">{l.name}</span>
                  {l.hidden && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-destructive/10 text-destructive">скрыта</span>
                  )}
                  <span className="text-xs text-muted-foreground ml-auto">
                    {new Date(l.createdAt).toLocaleString('ru-RU')}
                  </span>
                </div>
                {l.message && <p className="text-sm whitespace-pre-wrap">{l.message}</p>}
                {l.notes.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t">
                    {l.notes.map((n) => (
                      <div key={n.id} className="text-xs">
                        <span className="font-medium">{n.authorName}</span>
                        <span className="text-muted-foreground"> · {new Date(n.createdAt).toLocaleString('ru-RU')}</span>
                        <p className="whitespace-pre-wrap mt-0.5">{n.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

// ── Blacklist tab ──────────────────────────────────────────────────
function BlacklistTab({ onShowHistory }: { onShowHistory: (phone: string) => void }) {
  const { data: items = [], isLoading } = useBlacklist()
  const remove = useRemoveBlacklist()
  const [phone, setPhone] = useState('')
  const [reason, setReason] = useState('')
  const add = useAddBlacklist()

  const submit = async () => {
    if (!phone.trim()) return
    try {
      await add.mutateAsync({ phone: phone.trim(), reason: reason || undefined })
      toast.success('Добавлено')
      setPhone('')
      setReason('')
    } catch (e) { toast.error((e as Error).message) }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border bg-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Ban className="h-5 w-5 text-destructive" />
          <h2 className="font-semibold">Добавить номер в чёрный список</h2>
        </div>
        <div className="flex gap-2 flex-wrap items-end">
          <div className="flex-1 min-w-[12rem]">
            <Label>Номер телефона</Label>
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+7 (978) 123-45-67"
              className="font-mono"
            />
          </div>
          <div className="flex-1 min-w-[16rem]">
            <Label>Причина (опционально)</Label>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Спам / повторные ложные заявки" />
          </div>
          <Button onClick={submit} disabled={!phone.trim() || add.isPending}>
            <Plus className="h-4 w-4 mr-1.5" /> Заблокировать
          </Button>
        </div>
      </div>

      <div className="rounded-lg border bg-card divide-y">
        {isLoading ? (
          <div className="p-4 text-sm text-muted-foreground">Загрузка...</div>
        ) : items.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">
            Чёрный список пуст.
          </div>
        ) : (
          items.map((b) => (
            <div key={b.id} className="p-3 flex items-center gap-3 flex-wrap">
              <div className="flex-1 min-w-[14rem]">
                <div className="font-mono font-medium flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" /> {b.phone}
                </div>
                {b.reason && <p className="text-xs text-muted-foreground mt-1">{b.reason}</p>}
                <p className="text-xs text-muted-foreground mt-1">
                  Добавлено: {new Date(b.createdAt).toLocaleString('ru-RU')} · Заявок: <b className="text-foreground">{b.leadsCount}</b>
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => onShowHistory(b.phone)}>
                <History className="h-3.5 w-3.5 mr-1" /> Заявки
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  if (await confirmDialog({
                    title: 'Снять с чёрного списка?',
                    message: 'Заявки от этого номера снова станут видны.',
                    variant: 'default',
                    confirmText: 'Снять',
                  })) {
                    await remove.mutateAsync(b.id)
                    toast.success('Удалено из чёрного списка')
                  }
                }}
              >
                <ShieldOff className="h-3.5 w-3.5 mr-1" /> Снять
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

// ── Notification settings dialog ───────────────────────────────────
function NotificationSettingsDialog({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const settingsQ = useNotificationSettings(open)
  const candidatesQ = useNotificationCandidates(open)
  const update = useUpdateNotificationSettings()

  const [draft, setDraft] = useState<LeadNotificationSettings>({
    enabled: false, mode: 'all-admins', roleIds: [], userIds: [],
  })

  useEffect(() => {
    if (settingsQ.data) setDraft(settingsQ.data)
  }, [settingsQ.data])

  const toggleRole = (id: string) => {
    setDraft((d) => ({
      ...d,
      roleIds: d.roleIds.includes(id) ? d.roleIds.filter((x) => x !== id) : [...d.roleIds, id],
    }))
  }
  const toggleUser = (id: string) => {
    setDraft((d) => ({
      ...d,
      userIds: d.userIds.includes(id) ? d.userIds.filter((x) => x !== id) : [...d.userIds, id],
    }))
  }

  const save = async () => {
    try {
      await update.mutateAsync(draft)
      toast.success('Настройки сохранены')
      onClose()
    } catch (e) { toast.error((e as Error).message) }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="!max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-amber-500" /> Уведомления о новых заявках
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <section className="rounded-lg border bg-background p-4 flex items-center justify-between gap-3">
            <div>
              <Label className="mb-0 text-sm font-medium">Присылать уведомления на email</Label>
              <p className="text-xs text-muted-foreground mt-1">
                Каждая новая заявка с сайта будет отправляться выбранным получателям.
              </p>
            </div>
            <Switch
              checked={draft.enabled}
              onCheckedChange={(v) => setDraft({ ...draft, enabled: v })}
            />
          </section>

          {draft.enabled && (
            <>
              <section className="rounded-lg border bg-background p-4 space-y-3">
                <Label className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Кому отправлять
                </Label>
                <div className="grid gap-2">
                  {[
                    { id: 'all-admins', label: 'Всем администраторам', hint: 'Пользователи с ролью уровня 8 и выше' },
                    { id: 'roles', label: 'Выбранным ролям', hint: 'Любому пользователю с указанной ролью' },
                    { id: 'users', label: 'Выбранным пользователям', hint: 'Точечный выбор сотрудников' },
                  ].map((opt) => {
                    const active = draft.mode === (opt.id as any)
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraft({ ...draft, mode: opt.id as any })}
                        className={`text-left p-3 rounded-md border transition ${
                          active
                            ? 'border-primary bg-primary/5 ring-2 ring-primary/30'
                            : 'border-border hover:border-primary/40 hover:bg-muted/40'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <div className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${active ? 'border-primary' : 'border-muted-foreground/40'}`}>
                            {active && <div className="h-2 w-2 rounded-full bg-primary" />}
                          </div>
                          <span className="font-medium text-sm">{opt.label}</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 ml-6">{opt.hint}</p>
                      </button>
                    )
                  })}
                </div>
              </section>

              {draft.mode === 'roles' && (
                <section className="rounded-lg border bg-background p-4 space-y-2">
                  <Label className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                    Роли получателей
                  </Label>
                  {(candidatesQ.data?.roles ?? []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">Нет ролей с доступом ≥ 5.</p>
                  ) : (
                    (candidatesQ.data?.roles ?? []).map((r) => (
                      <label key={r.id} className="flex items-center gap-2 p-2 rounded hover:bg-muted/40 cursor-pointer">
                        <Checkbox checked={draft.roleIds.includes(r.id)} onCheckedChange={() => toggleRole(r.id)} />
                        <span className="font-medium text-sm">{r.name}</span>
                        <span className="text-xs text-muted-foreground ml-auto">
                          уровень {r.level} · пользователей: {r._count.users}
                        </span>
                      </label>
                    ))
                  )}
                </section>
              )}

              {draft.mode === 'users' && (
                <section className="rounded-lg border bg-background p-4 space-y-2">
                  <Label className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                    Пользователи
                  </Label>
                  {(candidatesQ.data?.users ?? []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">Нет администраторов.</p>
                  ) : (
                    <div className="max-h-72 overflow-y-auto -mx-2 px-2 space-y-1">
                      {(candidatesQ.data?.users ?? []).map((u) => (
                        <label key={u.id} className="flex items-center gap-3 p-2 rounded hover:bg-muted/40 cursor-pointer">
                          <Checkbox checked={draft.userIds.includes(u.id)} onCheckedChange={() => toggleUser(u.id)} />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">{u.name || u.email}</div>
                            <div className="text-xs text-muted-foreground truncate">{u.email}</div>
                          </div>
                          {u.roleData && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                              {u.roleData.name}
                            </span>
                          )}
                        </label>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Отмена</Button>
          <Button onClick={save} disabled={update.isPending}>
            {update.isPending ? 'Сохранение...' : 'Сохранить'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
