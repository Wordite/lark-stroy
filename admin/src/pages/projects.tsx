import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { confirmDialog } from '@/components/ui/confirm-dialog'
import { useProjects, useCreateProject, useUpdateProject, useDeleteProject, type ProjectInput } from '@/entities/project/api'
import { useActivities } from '@/entities/activity/api'
import { useSiteSettings } from '@/entities/contacts/api'
import type { Project } from '@/entities/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { MarkdownEditor } from '@/components/ui/markdown-editor'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Pencil, Trash2, Star, X } from 'lucide-react'
import { MediaUploader } from '@/components/MediaUploader'
import { mediaUrl } from '@/shared/api/mediaUrl'
import { ProjectCard } from '@/components/ProjectCard'

interface ImgState {
  mediaId: string
  url: string
  order: number
  isMain: boolean
}

interface FormState {
  id?: string
  title: string
  slug: string
  description: string
  shortDescription: string
  activityId: string
  area: string
  city: string
  address: string
  latitude: string
  longitude: string
  completedAt: string
  characteristics: { key: string; value: string }[]
  published: boolean
  previousImageId: string | null
  previousImageUrl: string | null
  images: ImgState[]
}

const empty: FormState = {
  title: '',
  slug: '',
  description: '',
  shortDescription: '',
  activityId: '',
  area: '',
  city: '',
  address: '',
  latitude: '',
  longitude: '',
  completedAt: '',
  characteristics: [],
  published: true,
  previousImageId: null,
  previousImageUrl: null,
  images: [],
}

interface AreaBucket { min: number; max: number | null; label: string }
function parseBuckets(json: string | undefined): AreaBucket[] {
  if (!json) return []
  try {
    const arr = JSON.parse(json)
    if (!Array.isArray(arr)) return []
    return arr.map((b: any) => ({
      min: Number(b.min) || 0,
      max: b.max == null || b.max === '' ? null : Number(b.max),
      label: String(b.label ?? ''),
    })).filter((b) => b.label.trim())
  } catch { return [] }
}
const DEFAULT_BUCKETS: AreaBucket[] = [
  { min: 0, max: 1000, label: 'до 1 000 м²' },
  { min: 1000, max: 5000, label: '1 000 – 5 000 м²' },
  { min: 5000, max: 10000, label: '5 000 – 10 000 м²' },
  { min: 10000, max: 30000, label: '10 000 – 30 000 м²' },
  { min: 30000, max: null, label: 'более 30 000 м²' },
]

export function ProjectsPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [activityId, setActivityId] = useState<string>('all')
  const [year, setYear] = useState<string>('all')
  const [city, setCity] = useState<string>('all')
  const [areaKey, setAreaKey] = useState<string>('all')

  const { data: settings = [] } = useSiteSettings()
  const buckets = useMemo(() => {
    const map: Record<string, string> = {}
    for (const s of settings) map[s.key] = s.value
    const parsed = parseBuckets(map.project_area_buckets)
    return parsed.length ? parsed : DEFAULT_BUCKETS
  }, [settings])
  const selectedBucket = areaKey === 'all' ? null : buckets[Number(areaKey)] ?? null

  const { data, isLoading } = useProjects({
    page,
    limit: 20,
    search,
    activityId: activityId === 'all' ? undefined : activityId,
    year: year === 'all' ? undefined : Number(year),
    city: city === 'all' ? undefined : city,
    areaMin: selectedBucket?.min,
    areaMax: selectedBucket?.max ?? undefined,
  })
  const { data: activities = [] } = useActivities()
  const cityOptions = useMemo(() => {
    const set = new Set<string>()
    for (const p of data?.items ?? []) if (p.city) set.add(p.city)
    return Array.from(set).sort()
  }, [data])
  const currentYear = new Date().getFullYear()
  const yearOptions = Array.from({ length: currentYear - 2017 }, (_, i) => currentYear - i)
  const hasFilters = search || activityId !== 'all' || year !== 'all' || city !== 'all' || areaKey !== 'all'
  const create = useCreateProject()
  const update = useUpdateProject()
  const remove = useDeleteProject()

  const [open, setOpen] = useState(false)
  const [form, setForm] = useState<FormState>(empty)

  const startCreate = () => {
    setForm({ ...empty, activityId: activities[0]?.id ?? '' })
    setOpen(true)
  }

  const startEdit = (p: Project) => {
    setForm({
      id: p.id,
      title: p.title,
      slug: p.slug,
      description: p.description,
      shortDescription: p.shortDescription ?? '',
      activityId: p.activityId,
      area: p.area?.toString() ?? '',
      city: p.city ?? '',
      address: p.address ?? '',
      latitude: p.latitude?.toString() ?? '',
      longitude: p.longitude?.toString() ?? '',
      completedAt: p.completedAt ? p.completedAt.slice(0, 10) : '',
      characteristics: Array.isArray(p.characteristics) ? p.characteristics : [],
      published: p.published,
      previousImageId: p.previousImageId,
      previousImageUrl: p.previousImage?.url ?? null,
      images: p.images.map((img) => ({
        mediaId: img.mediaId,
        url: img.url,
        order: img.order,
        isMain: img.isMain,
      })),
    })
    setOpen(true)
  }

  const submit = async () => {
    if (!form.title.trim() || !form.description.trim() || !form.activityId) {
      toast.error('Заполните название, описание и направление')
      return
    }
    const payload: ProjectInput = {
      title: form.title.trim(),
      slug: form.slug.trim() || undefined,
      description: form.description,
      shortDescription: form.shortDescription || undefined,
      activityId: form.activityId,
      area: form.area ? Number(form.area) : undefined,
      city: form.city || undefined,
      address: form.address || undefined,
      latitude: form.latitude ? Number(form.latitude) : undefined,
      longitude: form.longitude ? Number(form.longitude) : undefined,
      completedAt: form.completedAt ? new Date(form.completedAt).toISOString() : undefined,
      characteristics: form.characteristics.filter((c) => c.key.trim() && c.value.trim()),
      published: form.published,
      previousImageId: form.previousImageId,
      images: form.images.map((img, i) => ({
        mediaId: img.mediaId,
        order: i,
        isMain: img.isMain,
      })),
    }
    try {
      if (form.id) await update.mutateAsync({ id: form.id, ...payload })
      else await create.mutateAsync(payload)
      toast.success('Сохранено')
      setOpen(false)
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  const onDelete = async (id: string) => {
    if (!(await confirmDialog({ title: 'Удалить проект?', message: 'Это действие нельзя отменить.' }))) return
    await remove.mutateAsync(id)
    toast.success('Удалено')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Проекты</h1>
        <Button onClick={startCreate} disabled={activities.length === 0}>
          <Plus className="h-4 w-4 mr-2" /> Создать
        </Button>
      </div>

      {activities.length === 0 && (
        <div className="rounded-md border border-yellow-500/30 bg-yellow-500/10 p-3 text-sm">
          Сначала создайте хотя бы одну <a href="/activities" className="underline">направление</a>.
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <Label>Поиск</Label>
          <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Название..." className="w-56" />
        </div>
        <div>
          <Label>Направление</Label>
          <Select value={activityId} onValueChange={(v) => { setActivityId(v); setPage(1) }}>
            <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все направления</SelectItem>
              {activities.map((c) => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Год</Label>
          <Select value={year} onValueChange={(v) => { setYear(v); setPage(1) }}>
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все</SelectItem>
              {yearOptions.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Площадь</Label>
          <Select value={areaKey} onValueChange={(v) => { setAreaKey(v); setPage(1) }}>
            <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Любая площадь</SelectItem>
              {buckets.map((b, i) => <SelectItem key={i} value={String(i)}>{b.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {cityOptions.length > 0 && (
          <div>
            <Label>Город</Label>
            <Select value={city} onValueChange={(v) => { setCity(v); setPage(1) }}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все города</SelectItem>
                {cityOptions.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch(''); setActivityId('all'); setYear('all'); setCity('all'); setAreaKey('all'); setPage(1)
            }}
          >
            Сбросить
          </Button>
        )}
      </div>

      {isLoading ? (
        <p>Загрузка...</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data?.items.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              actions={
                <>
                  <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); startEdit(p) }}>
                    <Pencil className="h-3 w-3 mr-1" /> Изменить
                  </Button>
                  <Button size="sm" variant="destructive" onClick={(e) => { e.stopPropagation(); onDelete(p.id) }}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </>
              }
            />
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

      <ProjectDialog
        open={open}
        onOpenChange={setOpen}
        form={form}
        setForm={setForm}
        submit={submit}
        activities={activities}
      />
    </div>
  )
}

function ProjectDialog({ open, onOpenChange, form, setForm, submit, activities }: {
  open: boolean
  onOpenChange: (v: boolean) => void
  form: FormState
  setForm: (f: FormState) => void
  submit: () => void
  activities: { id: string; title: string }[]
}) {
  const setMain = (mediaId: string) => {
    setForm({
      ...form,
      images: form.images.map((img) => ({ ...img, isMain: img.mediaId === mediaId })),
    })
  }

  const removeImg = (mediaId: string) => {
    setForm({ ...form, images: form.images.filter((i) => i.mediaId !== mediaId) })
  }

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= form.images.length) return
    const copy = [...form.images]
    ;[copy[idx], copy[target]] = [copy[target], copy[idx]]
    setForm({ ...form, images: copy })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-[calc(100vw-100px)] w-[calc(100vw-100px)] max-h-[90vh] overflow-y-auto p-0 gap-0">
        <DialogHeader className="px-6 py-4 border-b sticky top-0 bg-card z-10">
          <DialogTitle className="text-xl">{form.id ? 'Редактирование проекта' : 'Новый проект'}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
          {/* Left column: textual fields */}
          <div className="lg:col-span-2 space-y-5">
            <section className="rounded-lg border bg-background p-4 space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Основное</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Название *</Label>
                  <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </div>
                <div>
                  <Label>Slug (опционально)</Label>
                  <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto" />
                </div>
              </div>
              <div>
                <Label>Направление *</Label>
                <Select value={form.activityId} onValueChange={(v) => setForm({ ...form, activityId: v })}>
                  <SelectTrigger><SelectValue placeholder="Выберите направление" /></SelectTrigger>
                  <SelectContent>
                    {activities.map((c) => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Краткое описание</Label>
                <Textarea value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} rows={2} />
              </div>
              <div>
                <Label>Описание (markdown) *</Label>
                <MarkdownEditor
                  value={form.description}
                  onChange={(v) => setForm({ ...form, description: v })}
                  rows={14}
                />
              </div>
            </section>

            <section className="rounded-lg border bg-background p-4 space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Параметры объекта</h3>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Площадь (м²)</Label>
                  <Input type="number" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
                </div>
                <div>
                  <Label>Город</Label>
                  <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                </div>
                <div>
                  <Label>Дата завершения</Label>
                  <Input type="date" value={form.completedAt} onChange={(e) => setForm({ ...form, completedAt: e.target.value })} />
                </div>
              </div>
              <div>
                <Label>Адрес</Label>
                <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div>
                <Label>Координаты для метки на карте</Label>
                <p className="text-xs text-muted-foreground mb-2 -mt-1">
                  Нужны для отображения метки проекта на главной странице на Яндекс-карте. Подсмотрите на yandex.ru/maps по адресу объекта.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Широта (latitude)</Label>
                    <Input value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} placeholder="44.95" />
                  </div>
                  <div>
                    <Label>Долгота (longitude)</Label>
                    <Input value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} placeholder="34.10" />
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right column: media + meta */}
          <div className="space-y-5">
            <section className="rounded-lg border bg-background p-4">
              <Label className="mb-2 block">Изображения (главное помечено звездой)</Label>
            <MediaUploader
              onUploaded={(media) => {
                const newImgs: ImgState[] = media.map((m, i) => ({
                  mediaId: m.id,
                  url: m.url,
                  order: form.images.length + i,
                  isMain: false,
                }))
                const next = [...form.images, ...newImgs]
                if (!next.some((i) => i.isMain) && next.length) next[0].isMain = true
                setForm({ ...form, images: next })
              }}
            />
            {form.images.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mt-3">
                {form.images.map((img, idx) => (
                  <div key={img.mediaId} className="relative rounded border bg-card overflow-hidden">
                    <img src={mediaUrl(img.url)} alt="" className="w-full h-32 object-cover" />
                    <div className="absolute top-1 right-1 flex gap-1">
                      <button
                        type="button"
                        onClick={() => setMain(img.mediaId)}
                        className={`h-6 w-6 rounded-full flex items-center justify-center ${img.isMain ? 'bg-yellow-500 text-white' : 'bg-black/50 text-white'}`}
                        title="Сделать главным"
                      >
                        <Star className="h-3 w-3" fill={img.isMain ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeImg(img.mediaId)}
                        className="h-6 w-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="absolute bottom-1 left-1 flex gap-1">
                      <button
                        type="button"
                        onClick={() => move(idx, -1)}
                        disabled={idx === 0}
                        className="h-6 px-1 rounded bg-black/50 text-white text-xs disabled:opacity-50"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        onClick={() => move(idx, 1)}
                        disabled={idx === form.images.length - 1}
                        className="h-6 px-1 rounded bg-black/50 text-white text-xs disabled:opacity-50"
                      >
                        →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            </section>

            <section className="rounded-lg border bg-background p-4">
              <Label className="mb-2 block">Изображение «До» (для блока До/После)</Label>
              {form.previousImageUrl && (
                <div className="mb-2 relative inline-block">
                  <img src={mediaUrl(form.previousImageUrl)} className="h-32 rounded border object-cover" alt="" />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, previousImageId: null, previousImageUrl: null })}
                    className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground h-6 w-6 rounded-full text-xs"
                  >
                    ×
                  </button>
                </div>
              )}
              <MediaUploader
                multiple={false}
                label='Загрузить «До»'
                onUploaded={(media) => {
                  if (media[0]) setForm({ ...form, previousImageId: media[0].id, previousImageUrl: media[0].url })
                }}
              />
            </section>

            <section className="rounded-lg border bg-background p-4">
              <Label className="mb-1 block">Характеристики</Label>
              <p className="text-xs text-muted-foreground mb-3">
                Список «параметр — значение». Отображается на странице проекта в правой колонке (площадь, материалы, сроки и т.п.).
              </p>
              <div className="space-y-2">
                {form.characteristics.map((c, i) => (
                  <div key={i} className="flex gap-2">
                    <Input
                      placeholder="Параметр"
                      value={c.key}
                      onChange={(e) => {
                        const next = [...form.characteristics]
                        next[i] = { ...next[i], key: e.target.value }
                        setForm({ ...form, characteristics: next })
                      }}
                    />
                    <Input
                      placeholder="Значение"
                      value={c.value}
                      onChange={(e) => {
                        const next = [...form.characteristics]
                        next[i] = { ...next[i], value: e.target.value }
                        setForm({ ...form, characteristics: next })
                      }}
                    />
                    <Button variant="ghost" size="icon" onClick={() => setForm({ ...form, characteristics: form.characteristics.filter((_, j) => j !== i) })}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setForm({ ...form, characteristics: [...form.characteristics, { key: '', value: '' }] })}
                >
                  <Plus className="h-3 w-3 mr-1" /> Добавить характеристику
                </Button>
              </div>
            </section>

            <section className="rounded-lg border bg-background p-4 flex items-center gap-3">
              <Switch checked={form.published} onCheckedChange={(v) => setForm({ ...form, published: v })} />
              <Label className="cursor-pointer mb-0">Опубликован</Label>
            </section>
          </div>
        </div>
        <DialogFooter className="px-6 py-4 border-t sticky bottom-0 bg-card">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button onClick={submit}>Сохранить</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
