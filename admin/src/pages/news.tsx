import { useState } from 'react'
import { toast } from 'sonner'
import { confirmDialog } from '@/components/ui/confirm-dialog'
import { useNewsList, useCreateNews, useUpdateNews, useDeleteNews, type NewsInput } from '@/entities/news/api'
import { mediaUrl } from '@/shared/api/mediaUrl'
import type { News } from '@/entities/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { MarkdownEditor } from '@/components/ui/markdown-editor'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { MediaUploader } from '@/components/MediaUploader'

interface FormState {
  id?: string
  title: string
  slug: string
  excerpt: string
  content: string
  imageId: string | null
  imageUrl: string | null
  published: boolean
}

const empty: FormState = {
  title: '', slug: '', excerpt: '', content: '', imageId: null, imageUrl: null, published: false,
}

export function NewsPage() {
  const [page, setPage] = useState(1)
  const { data, isLoading } = useNewsList(page, 20)
  const create = useCreateNews()
  const update = useUpdateNews()
  const remove = useDeleteNews()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<FormState>(empty)

  const startEdit = (n: News) => {
    setForm({
      id: n.id, title: n.title, slug: n.slug, excerpt: n.excerpt ?? '',
      content: n.content, imageId: n.imageId, imageUrl: n.image?.url ?? null,
      published: n.published,
    })
    setOpen(true)
  }

  const submit = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      toast.error('Заполните заголовок и контент')
      return
    }
    const payload: NewsInput = {
      title: form.title.trim(),
      slug: form.slug.trim() || undefined,
      excerpt: form.excerpt || undefined,
      content: form.content,
      imageId: form.imageId,
      published: form.published,
    }
    try {
      if (form.id) await update.mutateAsync({ id: form.id, ...payload })
      else await create.mutateAsync(payload)
      toast.success('Сохранено')
      setOpen(false)
    } catch (e) { toast.error((e as Error).message) }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Новости</h1>
        <Button onClick={() => { setForm(empty); setOpen(true) }}>
          <Plus className="h-4 w-4 mr-2" /> Создать
        </Button>
      </div>

      {isLoading ? <p>Загрузка...</p> : (
        <div className="rounded-lg border bg-card divide-y">
          {(data?.items ?? []).length === 0 && <div className="p-4 text-sm text-muted-foreground">Нет новостей</div>}
          {(data?.items ?? []).map((n) => (
            <div key={n.id} className="flex items-center gap-3 p-3">
              {n.image && <img src={mediaUrl(n.image.url)} className="w-16 h-16 rounded object-cover shrink-0" alt="" />}
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{n.title}</div>
                <div className="text-xs text-muted-foreground truncate">
                  /{n.slug} · {n.published ? 'опубликована' : 'черновик'}
                  {n.publishedAt && ` · ${n.publishedAt.slice(0, 10)}`}
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={() => startEdit(n)}><Pencil className="h-3 w-3" /></Button>
              <Button size="sm" variant="destructive" onClick={async () => { if (await confirmDialog({ title: 'Удалить новость?' })) { await remove.mutateAsync(n.id); toast.success('Удалено') } }}>
                <Trash2 className="h-3 w-3" />
              </Button>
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
        <DialogContent className="!max-w-[calc(100vw-100px)] w-[calc(100vw-100px)] max-h-[90vh] overflow-y-auto p-0 gap-0">
          <DialogHeader className="px-6 py-4 border-b sticky top-0 bg-card z-10">
            <DialogTitle className="text-xl">{form.id ? 'Редактирование новости' : 'Новая новость'}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
            <div className="lg:col-span-2 space-y-5">
              <section className="rounded-lg border bg-background p-4 space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Основное</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Заголовок *</Label>
                    <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                  </div>
                  <div>
                    <Label>Slug (опционально)</Label>
                    <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto" />
                  </div>
                </div>
                <div>
                  <Label>Краткое описание</Label>
                  <Textarea value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} rows={2} />
                </div>
                <div>
                  <Label>Контент (markdown) *</Label>
                  <MarkdownEditor
                    value={form.content}
                    onChange={(v) => setForm({ ...form, content: v })}
                    rows={16}
                  />
                </div>
              </section>
            </div>

            <div className="space-y-5">
              <section className="rounded-lg border bg-background p-4">
                <Label className="mb-2 block">Изображение</Label>
                {form.imageUrl && (
                  <div className="mb-3 relative inline-block">
                    <img src={mediaUrl(form.imageUrl)} className="h-40 rounded border object-cover" alt="" />
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, imageId: null, imageUrl: null })}
                      className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground h-6 w-6 rounded-full text-xs"
                    >
                      ×
                    </button>
                  </div>
                )}
                <MediaUploader
                  multiple={false}
                  onUploaded={(media) => {
                    if (media[0]) setForm({ ...form, imageId: media[0].id, imageUrl: media[0].url })
                  }}
                />
              </section>

              <section className="rounded-lg border bg-background p-4 flex items-center gap-3">
                <Switch checked={form.published} onCheckedChange={(v) => setForm({ ...form, published: v })} />
                <Label className="mb-0 cursor-pointer">Опубликована</Label>
              </section>
            </div>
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
