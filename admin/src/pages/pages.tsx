import { useState } from 'react'
import { toast } from 'sonner'
import { confirmDialog } from '@/components/ui/confirm-dialog'
import {
  usePages, useCreatePage, useUpdatePage, useDeletePage,
  type Page, type PageInput,
} from '@/entities/page/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { MarkdownEditor } from '@/components/ui/markdown-editor'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Plus, Pencil, Trash2, ExternalLink, FileText } from 'lucide-react'

const FRONTEND_URL = import.meta.env.VITE_FRONTEND_URL || 'http://localhost:3000'

interface FormState {
  id?: string
  title: string
  slug: string
  content: string
  published: boolean
  order: number
}

const empty: FormState = {
  title: '', slug: '', content: '', published: true, order: 0,
}

export function PagesPage() {
  const { data: items = [], isLoading } = usePages()
  const create = useCreatePage()
  const update = useUpdatePage()
  const remove = useDeletePage()

  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<FormState>(empty)

  const startCreate = () => {
    setForm(empty)
    setOpen(true)
  }

  const startEdit = (p: Page) => {
    setForm({
      id: p.id,
      title: p.title,
      slug: p.slug,
      content: p.content,
      published: p.published,
      order: p.order,
    })
    setOpen(true)
  }

  const submit = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      toast.error('Заполните заголовок и контент')
      return
    }
    const payload: PageInput = {
      title: form.title.trim(),
      slug: form.slug.trim() || undefined,
      content: form.content,
      published: form.published,
      order: form.order,
    }
    try {
      if (form.id) await update.mutateAsync({ id: form.id, ...payload })
      else await create.mutateAsync(payload)
      toast.success('Сохранено')
      setOpen(false)
    } catch (e) { toast.error((e as Error).message) }
  }

  const onDelete = async (id: string, title: string) => {
    if (!(await confirmDialog({ title: 'Удалить страницу?', message: `«${title}» будет удалена безвозвратно.` }))) return
    await remove.mutateAsync(id)
    toast.success('Удалено')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Страницы</h1>
          <p className="text-sm text-muted-foreground mt-1">Произвольные страницы сайта с markdown-контентом. Доступны по адресу /[slug] на фронте.</p>
        </div>
        <Button onClick={startCreate}>
          <Plus className="h-4 w-4 mr-2" /> Создать
        </Button>
      </div>

      {isLoading ? <p>Загрузка...</p> : (
        <div className="rounded-lg border bg-card divide-y">
          {items.length === 0 && (
            <div className="p-6 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
              <FileText className="h-8 w-8 opacity-50" />
              Страниц пока нет.
            </div>
          )}
          {items.map((p) => (
            <div key={p.id} className="flex items-center gap-3 p-3">
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{p.title}</div>
                <div className="text-xs text-muted-foreground truncate">
                  /{p.slug} · {p.published ? 'опубликована' : 'черновик'}
                </div>
              </div>
              <a
                href={`${FRONTEND_URL}/${p.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                title="Открыть на сайте"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
              <Button size="sm" variant="outline" onClick={() => startEdit(p)}><Pencil className="h-3 w-3" /></Button>
              <Button size="sm" variant="destructive" onClick={() => onDelete(p.id, p.title)}>
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="!max-w-[calc(100vw-100px)] w-[calc(100vw-100px)] max-h-[90vh] overflow-y-auto p-0 gap-0">
          <DialogHeader className="px-6 py-4 border-b sticky top-0 bg-card z-10">
            <DialogTitle className="text-xl">{form.id ? 'Редактирование страницы' : 'Новая страница'}</DialogTitle>
          </DialogHeader>
          <div className="p-6 space-y-5">
            <section className="rounded-lg border bg-background p-4 space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Основное</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Заголовок *</Label>
                  <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </div>
                <div>
                  <Label>Slug (URL: /{form.slug || 'auto'})</Label>
                  <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto" />
                </div>
              </div>
            </section>

            <section className="rounded-lg border bg-background p-4 space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Контент</h3>
              <MarkdownEditor
                value={form.content}
                onChange={(v) => setForm({ ...form, content: v })}
                rows={20}
              />
            </section>

            <section className="rounded-lg border bg-background p-4 grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <Switch checked={form.published} onCheckedChange={(v) => setForm({ ...form, published: v })} />
                <Label className="mb-0 cursor-pointer">Опубликована</Label>
              </div>
              <div>
                <Label>Порядок сортировки</Label>
                <Input type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} />
              </div>
            </section>
          </div>
          <DialogFooter className="px-6 py-4 border-t sticky bottom-0 bg-card">
            <Button variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
            <Button onClick={submit}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
