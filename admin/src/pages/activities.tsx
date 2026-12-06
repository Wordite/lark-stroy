import { useState } from 'react'
import { toast } from 'sonner'
import { confirmDialog } from '@/components/ui/confirm-dialog'
import {
  useActivities, useCreateActivity, useUpdateActivity, useDeleteActivity,
} from '@/entities/activity/api'
import { useCreateService, useUpdateService, useDeleteService } from '@/entities/service/api'
import type { Activity, Service } from '@/entities/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { SvgIconUpload } from '@/components/SvgIconUpload'
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight, Briefcase, Building2 } from 'lucide-react'

interface ActivityForm {
  id?: string
  title: string
  slug: string
  description: string
  color: string
  iconSvg: string
  iconWidth: number
  iconHeight: number
  order: number
  published: boolean
}

interface ServiceForm {
  id?: string
  activityId: string
  title: string
  slug: string
  description: string
  order: number
  published: boolean
}

const emptyA: ActivityForm = {
  title: '', slug: '', description: '', color: '#f97316',
  iconSvg: '', iconWidth: 24, iconHeight: 24, order: 0, published: true,
}

export function ActivitiesPage() {
  const { data = [], isLoading } = useActivities()
  const createA = useCreateActivity()
  const updateA = useUpdateActivity()
  const removeA = useDeleteActivity()
  const createS = useCreateService()
  const updateS = useUpdateService()
  const removeS = useDeleteService()

  const [openA, setOpenA] = useState(false)
  const [formA, setFormA] = useState<ActivityForm>(emptyA)
  const [openS, setOpenS] = useState(false)
  const [formS, setFormS] = useState<ServiceForm>({ activityId: '', title: '', slug: '', description: '', order: 0, published: true })
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const submitActivity = async () => {
    try {
      const payload = {
        title: formA.title.trim(),
        slug: formA.slug.trim() || undefined,
        description: formA.description,
        color: formA.color,
        iconSvg: formA.iconSvg || undefined,
        iconWidth: formA.iconWidth,
        iconHeight: formA.iconHeight,
        order: formA.order,
        published: formA.published,
      }
      if (formA.id) await updateA.mutateAsync({ id: formA.id, ...payload })
      else await createA.mutateAsync(payload)
      toast.success('Сохранено')
      setOpenA(false)
    } catch (e) { toast.error((e as Error).message) }
  }

  const submitService = async () => {
    try {
      const payload = {
        activityId: formS.activityId,
        title: formS.title.trim(),
        slug: formS.slug.trim() || undefined,
        description: formS.description,
        order: formS.order,
        published: formS.published,
      }
      if (formS.id) await updateS.mutateAsync({ id: formS.id, ...payload })
      else await createS.mutateAsync(payload)
      toast.success('Сохранено')
      setOpenS(false)
    } catch (e) { toast.error((e as Error).message) }
  }

  const startCreateActivity = () => {
    setFormA(emptyA)
    setOpenA(true)
  }
  const startEditActivity = (a: Activity) => {
    setFormA({
      id: a.id, title: a.title, slug: a.slug, description: a.description,
      color: a.color, iconSvg: a.iconSvg ?? '',
      iconWidth: a.iconWidth, iconHeight: a.iconHeight,
      order: a.order, published: a.published,
    })
    setOpenA(true)
  }
  const startCreateService = (activityId: string) => {
    setFormS({ activityId, title: '', slug: '', description: '', order: 0, published: true })
    setOpenS(true)
  }
  const startEditService = (s: Service) => {
    setFormS({
      id: s.id, activityId: s.activityId, title: s.title, slug: s.slug,
      description: s.description, order: s.order, published: s.published,
    })
    setOpenS(true)
  }

  const toggle = (id: string) => {
    const next = new Set(expanded)
    if (next.has(id)) next.delete(id); else next.add(id)
    setExpanded(next)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Направления и услуги</h1>
        <Button onClick={startCreateActivity}>
          <Plus className="h-4 w-4 mr-2" /> Создать направление
        </Button>
      </div>

      {isLoading ? <p>Загрузка...</p> : (
        <div className="grid gap-3">
          {data.map((a) => {
            const isOpen = expanded.has(a.id)
            return (
              <div
                key={a.id}
                className={`rounded-xl border bg-card overflow-hidden transition-all ${
                  isOpen ? 'ring-1 ring-primary/30' : 'hover:border-primary/40'
                }`}
              >
                <div className="flex items-stretch">
                  <button
                    onClick={() => toggle(a.id)}
                    className="flex items-center gap-4 flex-1 text-left p-4 hover:bg-muted/30 transition-colors"
                  >
                    <div
                      className="h-14 w-14 rounded-lg shrink-0 flex items-center justify-center [&>svg]:w-7 [&>svg]:h-7 [&>svg]:fill-current [&_path]:fill-current border"
                      style={{
                        backgroundColor: a.color + '15',
                        color: a.color,
                        borderColor: a.color + '40',
                      }}
                      dangerouslySetInnerHTML={a.iconSvg ? { __html: a.iconSvg } : undefined}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="font-semibold text-base truncate">{a.title}</div>
                        {!a.published && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-muted text-muted-foreground">
                            скрыто
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1 flex items-center gap-3 flex-wrap">
                        <span className="font-mono">/{a.slug}</span>
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="h-3 w-3" /> услуг: <b className="text-foreground">{a.services.length}</b>
                        </span>
                        {typeof a._count?.projects === 'number' && (
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="h-3 w-3" /> проектов: <b className="text-foreground">{a._count.projects}</b>
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-muted-foreground">
                      {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    </div>
                  </button>
                  <div className="flex gap-1.5 items-center px-3 border-l bg-muted/20">
                    <Button size="sm" variant="outline" onClick={() => startEditActivity(a)} title="Редактировать">
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      title="Удалить"
                      onClick={async () => {
                        if (await confirmDialog({ title: 'Удалить направление?' })) {
                          await removeA.mutateAsync(a.id)
                          toast.success('Удалено')
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t bg-background/50 p-4 space-y-2">
                    {a.services.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-3">
                        У направления пока нет услуг.
                      </p>
                    ) : (
                      a.services.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between rounded-lg border bg-card p-3 hover:border-primary/40 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-sm truncate">{s.title}</div>
                            {!s.published && (
                              <div className="text-xs text-muted-foreground">скрыто</div>
                            )}
                          </div>
                          <div className="flex gap-1.5 shrink-0">
                            <Button size="sm" variant="outline" onClick={() => startEditService(s)}>
                              <Pencil className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={async () => {
                                if (await confirmDialog({ title: 'Удалить услугу?' })) {
                                  await removeS.mutateAsync(s.id)
                                  toast.success('Удалено')
                                }
                              }}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                    <Button size="sm" variant="outline" onClick={() => startCreateService(a.id)} className="w-full">
                      <Plus className="h-3.5 w-3.5 mr-1.5" /> Добавить услугу
                    </Button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <Dialog open={openA} onOpenChange={setOpenA}>
        <DialogContent className="!max-w-3xl w-full max-h-[90vh] overflow-y-auto p-0 gap-0">
          <DialogHeader className="px-6 py-4 border-b sticky top-0 bg-card z-10">
            <DialogTitle className="text-xl">
              {formA.id ? 'Редактирование направления' : 'Новое направление'}
            </DialogTitle>
          </DialogHeader>

          <div className="p-6 space-y-5">
            <section className="rounded-lg border bg-background p-4 space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Основное</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Название *</Label>
                  <Input value={formA.title} onChange={(e) => setFormA({ ...formA, title: e.target.value })} />
                </div>
                <div>
                  <Label>Slug (URL: /services/{formA.slug || 'auto'})</Label>
                  <Input value={formA.slug} onChange={(e) => setFormA({ ...formA, slug: e.target.value })} placeholder="auto" />
                </div>
              </div>
              <div>
                <Label>Описание</Label>
                <Textarea
                  value={formA.description}
                  onChange={(e) => setFormA({ ...formA, description: e.target.value })}
                  rows={4}
                  placeholder="Краткое описание направления, отображается под заголовком на странице направления."
                />
              </div>
            </section>

            <section className="rounded-lg border bg-background p-4 space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Иконка и цвет</h3>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4 items-start">
                <div>
                  <Label>SVG-иконка</Label>
                  <SvgIconUpload
                    value={formA.iconSvg}
                    onChange={(svg) => setFormA({ ...formA, iconSvg: svg ?? '' })}
                  />
                </div>
                <div className="rounded-lg border p-3 flex flex-col items-center gap-2 min-w-[8rem]">
                  <span className="text-xs text-muted-foreground">Превью</span>
                  {formA.iconSvg ? (
                    <div
                      className="h-16 w-16 rounded-lg flex items-center justify-center [&>svg]:w-8 [&>svg]:h-8 [&>svg]:fill-current [&_path]:fill-current border"
                      style={{
                        backgroundColor: formA.color + '15',
                        color: formA.color,
                        borderColor: formA.color + '40',
                      }}
                      dangerouslySetInnerHTML={{ __html: formA.iconSvg }}
                    />
                  ) : (
                    <div
                      className="h-16 w-16 rounded-lg flex items-center justify-center border"
                      style={{
                        backgroundColor: formA.color + '15',
                        borderColor: formA.color + '40',
                      }}
                    >
                      <span className="text-xs text-muted-foreground">SVG</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Цвет</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={formA.color}
                      onChange={(e) => setFormA({ ...formA, color: e.target.value })}
                      className="w-12 p-1 h-9 shrink-0"
                    />
                    <Input
                      value={formA.color}
                      onChange={(e) => setFormA({ ...formA, color: e.target.value })}
                      className="font-mono"
                    />
                  </div>
                </div>
                <div>
                  <Label>Ширина иконки</Label>
                  <Input
                    type="number"
                    value={formA.iconWidth}
                    onChange={(e) => setFormA({ ...formA, iconWidth: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <Label>Высота иконки</Label>
                  <Input
                    type="number"
                    value={formA.iconHeight}
                    onChange={(e) => setFormA({ ...formA, iconHeight: Number(e.target.value) })}
                  />
                </div>
              </div>
            </section>

            <section className="rounded-lg border bg-background p-4 grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <Switch checked={formA.published} onCheckedChange={(v) => setFormA({ ...formA, published: v })} />
                <Label className="mb-0 cursor-pointer">Опубликовано</Label>
              </div>
              <div>
                <Label>Порядок сортировки</Label>
                <Input
                  type="number"
                  value={formA.order}
                  onChange={(e) => setFormA({ ...formA, order: Number(e.target.value) })}
                />
              </div>
            </section>
          </div>

          <DialogFooter className="px-6 py-4 border-t sticky bottom-0 bg-card">
            <Button variant="outline" onClick={() => setOpenA(false)}>Отмена</Button>
            <Button onClick={submitActivity}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={openS} onOpenChange={setOpenS}>
        <DialogContent className="!max-w-xl">
          <DialogHeader>
            <DialogTitle>{formS.id ? 'Редактирование услуги' : 'Новая услуга'}</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground -mt-1 mb-1">
            Услуги показываются списком на блоке направления и в виджете «Что мы строим». Отдельной страницы не имеют.
          </p>
          <div className="grid gap-3">
            <div>
              <Label>Название *</Label>
              <Input value={formS.title} onChange={(e) => setFormS({ ...formS, title: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-3">
                <Switch checked={formS.published} onCheckedChange={(v) => setFormS({ ...formS, published: v })} />
                <Label className="mb-0 cursor-pointer">Опубликовано</Label>
              </div>
              <div>
                <Label>Порядок</Label>
                <Input
                  type="number"
                  value={formS.order}
                  onChange={(e) => setFormS({ ...formS, order: Number(e.target.value) })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenS(false)}>Отмена</Button>
            <Button onClick={submitService}>Сохранить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
