import { useState } from 'react'
import { toast } from 'sonner'
import { confirmDialog } from '@/components/ui/confirm-dialog'
import {
  useFooterColumns,
  useCreateFooterColumn, useUpdateFooterColumn, useDeleteFooterColumn,
  useCreateFooterLink, useUpdateFooterLink, useDeleteFooterLink,
} from '@/entities/footer/api'
import type { FooterColumn, FooterLink } from '@/entities/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  Plus, Pencil, Trash2, Columns3, Link2, GripVertical, ExternalLink, FileText,
} from 'lucide-react'

export function FooterEditorPage() {
  const { data = [], isLoading } = useFooterColumns()
  const createCol = useCreateFooterColumn()
  const updateCol = useUpdateFooterColumn()
  const removeCol = useDeleteFooterColumn()
  const createLink = useCreateFooterLink()
  const updateLink = useUpdateFooterLink()
  const removeLink = useDeleteFooterLink()

  const [colDialog, setColDialog] = useState<{ id?: string; title: string; order: number } | null>(null)
  const [linkDialog, setLinkDialog] = useState<{ id?: string; columnId: string; label: string; href: string; order: number } | null>(null)

  const submitCol = async () => {
    if (!colDialog) return
    try {
      const payload = { title: colDialog.title.trim(), order: colDialog.order }
      if (colDialog.id) await updateCol.mutateAsync({ id: colDialog.id, ...payload })
      else await createCol.mutateAsync(payload)
      toast.success('Сохранено')
      setColDialog(null)
    } catch (e) { toast.error((e as Error).message) }
  }

  const submitLink = async () => {
    if (!linkDialog) return
    try {
      const payload = { label: linkDialog.label.trim(), href: linkDialog.href.trim(), order: linkDialog.order }
      if (linkDialog.id) await updateLink.mutateAsync({ id: linkDialog.id, ...payload })
      else await createLink.mutateAsync({ columnId: linkDialog.columnId, ...payload })
      toast.success('Сохранено')
      setLinkDialog(null)
    } catch (e) { toast.error((e as Error).message) }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Футер сайта</h1>
          <p className="text-muted-foreground mt-1">Колонки навигации и ссылок в нижней части сайта.</p>
        </div>
        <Button onClick={() => setColDialog({ title: '', order: data.length })} size="lg">
          <Plus className="h-4 w-4 mr-2" /> Новая колонка
        </Button>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Загрузка...</p>
      ) : data.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed bg-card p-12 text-center">
          <Columns3 className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
          <h3 className="text-lg font-semibold">Колонок пока нет</h3>
          <p className="text-sm text-muted-foreground mt-1 mb-4">
            Создайте колонку (например «О компании» или «Услуги») и добавьте в неё ссылки.
          </p>
          <Button onClick={() => setColDialog({ title: '', order: 0 })}>
            <Plus className="h-4 w-4 mr-2" /> Создать первую колонку
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.map((c) => (
            <ColumnCard
              key={c.id}
              col={c}
              onEditColumn={() => setColDialog({ id: c.id, title: c.title, order: c.order })}
              onDeleteColumn={async () => {
                if (await confirmDialog({ title: 'Удалить колонку?', message: `«${c.title}» будет удалена вместе со всеми ссылками.` })) {
                  await removeCol.mutateAsync(c.id)
                  toast.success('Удалено')
                }
              }}
              onAddLink={() => setLinkDialog({ columnId: c.id, label: '', href: '', order: c.links.length })}
              onEditLink={(l) => setLinkDialog({ id: l.id, columnId: c.id, label: l.label, href: l.href, order: l.order })}
              onDeleteLink={async (l) => {
                if (await confirmDialog({ title: 'Удалить ссылку?', message: `«${l.label}»` })) {
                  await removeLink.mutateAsync(l.id)
                  toast.success('Удалено')
                }
              }}
            />
          ))}
        </div>
      )}

      <Dialog open={!!colDialog} onOpenChange={(v) => !v && setColDialog(null)}>
        <DialogContent className="!max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Columns3 className="h-5 w-5 text-sky-500" />
              {colDialog?.id ? 'Редактирование колонки' : 'Новая колонка'}
            </DialogTitle>
          </DialogHeader>
          {colDialog && (
            <div className="grid gap-4">
              <div>
                <Label className="flex items-center gap-1.5 mb-1.5"><FileText className="h-3.5 w-3.5" /> Заголовок</Label>
                <Input
                  value={colDialog.title}
                  onChange={(e) => setColDialog({ ...colDialog, title: e.target.value })}
                  placeholder="О компании, Услуги, Контакты..."
                />
              </div>
              <div>
                <Label className="flex items-center gap-1.5 mb-1.5"><GripVertical className="h-3.5 w-3.5" /> Порядок</Label>
                <Input
                  type="number"
                  value={colDialog.order}
                  onChange={(e) => setColDialog({ ...colDialog, order: Number(e.target.value) })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setColDialog(null)}>Отмена</Button>
            <Button onClick={submitCol} disabled={!colDialog?.title.trim()}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!linkDialog} onOpenChange={(v) => !v && setLinkDialog(null)}>
        <DialogContent className="!max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Link2 className="h-5 w-5 text-emerald-500" />
              {linkDialog?.id ? 'Редактирование ссылки' : 'Новая ссылка'}
            </DialogTitle>
          </DialogHeader>
          {linkDialog && (
            <div className="grid gap-4">
              <div>
                <Label className="flex items-center gap-1.5 mb-1.5"><FileText className="h-3.5 w-3.5" /> Текст ссылки</Label>
                <Input
                  value={linkDialog.label}
                  onChange={(e) => setLinkDialog({ ...linkDialog, label: e.target.value })}
                  placeholder="О компании"
                />
              </div>
              <div>
                <Label className="flex items-center gap-1.5 mb-1.5"><ExternalLink className="h-3.5 w-3.5" /> URL</Label>
                <Input
                  value={linkDialog.href}
                  onChange={(e) => setLinkDialog({ ...linkDialog, href: e.target.value })}
                  placeholder="/projects или https://..."
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Внутренняя ссылка: <code className="text-foreground">/projects</code>. Внешняя: <code className="text-foreground">https://...</code>
                </p>
              </div>
              <div>
                <Label className="flex items-center gap-1.5 mb-1.5"><GripVertical className="h-3.5 w-3.5" /> Порядок</Label>
                <Input
                  type="number"
                  value={linkDialog.order}
                  onChange={(e) => setLinkDialog({ ...linkDialog, order: Number(e.target.value) })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setLinkDialog(null)}>Отмена</Button>
            <Button onClick={submitLink} disabled={!linkDialog?.label.trim() || !linkDialog?.href.trim()}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ColumnCard({ col, onEditColumn, onDeleteColumn, onAddLink, onEditLink, onDeleteLink }: {
  col: FooterColumn
  onEditColumn: () => void
  onDeleteColumn: () => void
  onAddLink: () => void
  onEditLink: (l: FooterLink) => void
  onDeleteLink: (l: FooterLink) => void
}) {
  return (
    <div className="rounded-xl border bg-card overflow-hidden ring-1 ring-sky-500/10 hover:ring-sky-500/30 transition-all">
      <div className="px-4 py-3 flex items-center justify-between border-b bg-muted/30">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 rounded-md bg-sky-500/10 text-sky-500 flex items-center justify-center shrink-0">
            <Columns3 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold truncate">{col.title}</div>
            <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <span className="inline-flex items-center gap-0.5">
                <GripVertical className="h-3 w-3" /> {col.order}
              </span>
              <span>·</span>
              <span>{col.links.length} ссылок</span>
            </div>
          </div>
        </div>
        <div className="flex gap-1 shrink-0">
          <Button size="sm" variant="ghost" onClick={onEditColumn}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" onClick={onDeleteColumn}>
            <Trash2 className="h-3.5 w-3.5 text-destructive" />
          </Button>
        </div>
      </div>

      <div className="p-3 space-y-1.5">
        {col.links.length === 0 ? (
          <div className="text-center py-4 text-xs text-muted-foreground border-2 border-dashed rounded-md">
            Ссылок пока нет
          </div>
        ) : (
          col.links.map((l) => {
            const isExternal = l.href.startsWith('http')
            return (
              <div
                key={l.id}
                className="group flex items-center gap-2 rounded-md border p-2.5 hover:border-primary/40 hover:bg-muted/30 transition-colors"
              >
                <div className="h-7 w-7 rounded bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                  {isExternal ? <ExternalLink className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{l.label}</div>
                  <div className="text-[11px] text-muted-foreground truncate font-mono">{l.href}</div>
                </div>
                <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button size="sm" variant="ghost" onClick={() => onEditLink(l)} className="h-7 w-7 p-0">
                    <Pencil className="h-3 w-3" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => onDeleteLink(l)} className="h-7 w-7 p-0">
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              </div>
            )
          })
        )}
        <Button size="sm" variant="outline" onClick={onAddLink} className="w-full mt-2">
          <Plus className="h-3.5 w-3.5 mr-1.5" /> Добавить ссылку
        </Button>
      </div>
    </div>
  )
}
