import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  useActivities,
  useActivityBySlug,
  useUpdateActivityContent,
  useUpdateActivity,
} from '@/entities/activity/api'
import { useProjects } from '@/entities/project/api'
import type { HomeBlockMode, Project } from '@/entities/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ProjectPickerDialog } from '@/components/ProjectPickerDialog'
import { MediaUploader } from '@/components/MediaUploader'
import { mediaUrl } from '@/shared/api/mediaUrl'
import { Save, Pencil, Plus, X, Briefcase, Layers, Trophy, Route, Hash } from 'lucide-react'

interface PointForm {
  text: string
  iconId: string | null
  iconUrl?: string | null
}

interface StepForm {
  number: string
  title: string
  description: string
}

const MODE_LABEL: Record<HomeBlockMode, string> = {
  latest: 'Последние проекты (все)',
  latest_by_category: 'Последние проекты этого направления',
  manual: 'Ручной выбор',
}

export function ActivitiesContentPage() {
  const { data: list = [], isLoading } = useActivities()
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null)

  useEffect(() => {
    if (!selectedSlug && list.length) setSelectedSlug(list[0].slug)
  }, [list, selectedSlug])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Контент направлений</h1>
        <p className="text-muted-foreground mt-1">
          Заполнение контента страницы конкретного направления (/services/[slug]).
        </p>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Загрузка...</p>
      ) : list.length === 0 ? (
        <div className="rounded-md border border-yellow-500/30 bg-yellow-500/10 p-3 text-sm">
          Сначала создайте направление на странице «Направления».
        </div>
      ) : (
        <>
          <div>
            <Label className="mb-1.5 block">Направление</Label>
            <Select value={selectedSlug ?? ''} onValueChange={setSelectedSlug}>
              <SelectTrigger className="w-full md:w-[24rem]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {list.map((a) => (
                  <SelectItem key={a.id} value={a.slug}>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-3 w-3 rounded" style={{ backgroundColor: a.color }} />
                      {a.title}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedSlug && <ActivityContentEditor slug={selectedSlug} />}
        </>
      )}
    </div>
  )
}

function ActivityContentEditor({ slug }: { slug: string }) {
  const { data: activity, isLoading } = useActivityBySlug(slug)
  const updateBase = useUpdateActivity()
  const updateContent = useUpdateActivityContent()
  const { data: projectsData } = useProjects({ limit: 200 })

  const [head, setHead] = useState({ title: '', description: '' })
  const [points, setPoints] = useState<PointForm[]>([])
  const [steps, setSteps] = useState<StepForm[]>([])
  const [sliderMode, setSliderMode] = useState<HomeBlockMode>('latest_by_category')
  const [sliderLimit, setSliderLimit] = useState(8)
  const [manualIds, setManualIds] = useState<string[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)

  useEffect(() => {
    if (!activity) return
    setHead({ title: activity.title, description: activity.description })
    setPoints(
      (activity.whatWeBuildPoints ?? []).map((p) => ({
        text: p.text,
        iconId: p.iconId ?? null,
        iconUrl: p.iconUrl ?? null,
      }))
    )
    const stepsArr = Array.isArray(activity.realizationSteps) ? activity.realizationSteps : []
    setSteps(
      Array.from({ length: 5 }, (_, i) => stepsArr[i] ?? {
        number: String(i + 1).padStart(2, '0'),
        title: '',
        description: '',
      })
    )
    setSliderMode(activity.sliderMode)
    setSliderLimit(activity.sliderLimit)
    setManualIds((activity.manualProjects ?? []).map((m) => m.projectId))
  }, [activity])

  if (isLoading || !activity) return <p className="text-muted-foreground">Загрузка...</p>

  const setPoint = (idx: number, patch: Partial<PointForm>) =>
    setPoints(points.map((p, i) => (i === idx ? { ...p, ...patch } : p)))
  const removePoint = (idx: number) => setPoints(points.filter((_, i) => i !== idx))
  const addPoint = () => {
    if (points.length >= 5) return
    setPoints([...points, { text: '', iconId: null, iconUrl: null }])
  }

  const setStep = (idx: number, patch: Partial<StepForm>) =>
    setSteps(steps.map((s, i) => (i === idx ? { ...s, ...patch } : s)))

  const selectedProjects: Project[] = manualIds
    .map((id) => projectsData?.items.find((p) => p.id === id))
    .filter((p): p is Project => Boolean(p))

  const saveAll = async () => {
    try {
      await updateBase.mutateAsync({
        id: activity.id,
        title: head.title,
        description: head.description,
      })
      await updateContent.mutateAsync({
        id: activity.id,
        whatWeBuildPoints: points.map((p, i) => ({
          text: p.text,
          iconId: p.iconId ?? null,
          order: i,
        })),
        realizationSteps: steps.map((s, i) => ({ ...s, number: String(i + 1).padStart(2, '0') })),
        sliderMode,
        sliderLimit,
        sliderManualProjects: manualIds.map((projectId, order) => ({ projectId, order })),
      })
      toast.success('Сохранено')
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border bg-card overflow-hidden ring-1 ring-primary/20">
        <div className="px-5 py-4 flex items-center justify-between border-b bg-muted/30">
          <div className="flex items-center gap-3">
            <div
              className="h-11 w-11 rounded-lg flex items-center justify-center [&>svg]:w-6 [&>svg]:h-6 [&>svg]:fill-current [&_path]:fill-current"
              style={{ backgroundColor: activity.color + '20', color: activity.color }}
              dangerouslySetInnerHTML={activity.iconSvg ? { __html: activity.iconSvg } : undefined}
            />
            <div>
              <h2 className="text-lg font-semibold leading-tight">{activity.title}</h2>
              <p className="text-xs text-muted-foreground mt-0.5">/services/{activity.slug}</p>
            </div>
          </div>
          <Button onClick={saveAll} disabled={updateBase.isPending || updateContent.isPending}>
            <Save className="h-4 w-4 mr-2" />
            {updateBase.isPending || updateContent.isPending ? 'Сохранение...' : 'Сохранить всё'}
          </Button>
        </div>
      </div>

      <Section title="Шапка страницы" Icon={Briefcase} accent="bg-amber-500/10 text-amber-500" ring="ring-amber-500/20">
        <p className="text-xs text-muted-foreground mb-3">
          Иконка и цвет настраиваются на странице «Направления».
        </p>
        <div className="grid gap-3">
          <div>
            <Label className="mb-1.5 block">Заголовок</Label>
            <Input value={head.title} onChange={(e) => setHead({ ...head, title: e.target.value })} />
          </div>
          <div>
            <Label className="mb-1.5 block">Описание</Label>
            <Textarea rows={3} value={head.description} onChange={(e) => setHead({ ...head, description: e.target.value })} />
          </div>
        </div>
      </Section>

      <Section title="Что мы строим (5 пунктов)" Icon={Layers} accent="bg-sky-500/10 text-sky-500" ring="ring-sky-500/20">
        <p className="text-xs text-muted-foreground mb-3">
          Список с иконкой + текстом, выводится после шапки направления (макс. 5).
        </p>
        <div className="space-y-3">
          {points.map((p, i) => (
            <div key={i} className="flex items-end gap-3 p-3 rounded-lg border bg-background">
              <div className="shrink-0">
                <Label className="text-xs mb-1.5 block">Иконка</Label>
                <div className="flex items-center gap-2">
                  <div className="h-12 w-12 rounded border bg-muted/30 flex items-center justify-center overflow-hidden">
                    {p.iconUrl ? (
                      <img src={mediaUrl(p.iconUrl)} alt="" className="max-h-10 max-w-10 object-contain" />
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </div>
                  <MediaUploader
                    multiple={false}
                    label="Загрузить"
                    onUploaded={(media) => {
                      if (media[0]) setPoint(i, { iconId: media[0].id, iconUrl: media[0].url })
                    }}
                  />
                </div>
              </div>
              <div className="flex-1">
                <Label className="text-xs mb-1.5 block">Текст</Label>
                <Input value={p.text} onChange={(e) => setPoint(i, { text: e.target.value })} />
              </div>
              <Button variant="ghost" size="icon" onClick={() => removePoint(i)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
          {points.length < 5 && (
            <Button variant="outline" size="sm" onClick={addPoint}>
              <Plus className="h-3.5 w-3.5 mr-1.5" /> Добавить пункт
            </Button>
          )}
        </div>
      </Section>

      <Section title="Этапы реализации (5 шагов)" Icon={Route} accent="bg-indigo-500/10 text-indigo-500" ring="ring-indigo-500/20">
        <div className="grid gap-3 md:grid-cols-2">
          {steps.map((s, i) => (
            <div key={i} className="rounded-lg border bg-background p-3 space-y-2">
              <div className="flex items-center gap-3">
                <div className="shrink-0 h-9 w-12 rounded-md bg-muted/40 border flex items-center justify-center text-sm font-semibold text-muted-foreground">
                  {String(i + 1).padStart(2, '0')}
                </div>
                <div className="flex-1">
                  <Label className="text-xs">Заголовок</Label>
                  <Input value={s.title} onChange={(e) => setStep(i, { title: e.target.value })} />
                </div>
              </div>
              <div>
                <Label className="text-xs">Описание</Label>
                <Textarea rows={2} value={s.description} onChange={(e) => setStep(i, { description: e.target.value })} />
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Слайдер реализованных проектов" Icon={Trophy} accent="bg-rose-500/10 text-rose-500" ring="ring-rose-500/20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
          {(['latest', 'latest_by_category', 'manual'] as HomeBlockMode[]).map((mode) => {
            const isActive = sliderMode === mode
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setSliderMode(mode)}
                className={`text-left p-3 rounded-lg border ${isActive ? 'border-primary bg-primary/5 ring-2 ring-primary/30' : 'border-border hover:border-primary/40 hover:bg-muted/40'}`}
              >
                <div className="flex items-center gap-2">
                  <div className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${isActive ? 'border-primary' : 'border-muted-foreground/40'}`}>
                    {isActive && <div className="h-2 w-2 rounded-full bg-primary" />}
                  </div>
                  <span className="font-medium text-sm">{MODE_LABEL[mode]}</span>
                </div>
              </button>
            )
          })}
        </div>

        {sliderMode !== 'manual' && (
          <div>
            <Label className="flex items-center gap-1.5 mb-1.5"><Hash className="h-3.5 w-3.5" /> Количество слайдов</Label>
            <Input
              type="number"
              min={1}
              max={20}
              value={sliderLimit}
              onChange={(e) => setSliderLimit(Number(e.target.value))}
              className="md:w-48"
            />
          </div>
        )}

        {sliderMode === 'manual' && (
          <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Label>Выбранные проекты ({selectedProjects.length})</Label>
              <Button variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
                <Pencil className="h-3.5 w-3.5 mr-1.5" />
                {selectedProjects.length > 0 ? 'Изменить выбор' : 'Выбрать проекты'}
              </Button>
            </div>
            {selectedProjects.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground border-2 border-dashed rounded-lg">
                Проекты не выбраны.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {selectedProjects.map((p) => (
                  <ProjectChip
                    key={p.id}
                    project={p}
                    onRemove={() => setManualIds(manualIds.filter((id) => id !== p.id))}
                  />
                ))}
              </div>
            )}
            <ProjectPickerDialog
              open={pickerOpen}
              onOpenChange={setPickerOpen}
              selectedIds={manualIds}
              onConfirm={setManualIds}
            />
          </div>
        )}
      </Section>
    </div>
  )
}

function Section({
  title, Icon, accent, ring, children,
}: {
  title: string
  Icon: typeof Briefcase
  accent: string
  ring: string
  children: React.ReactNode
}) {
  return (
    <div className={`rounded-xl border bg-card overflow-hidden ring-1 ${ring}`}>
      <div className="px-5 py-3 flex items-center gap-3 border-b bg-muted/30">
        <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${accent}`}>
          <Icon className="h-4 w-4" />
        </div>
        <h3 className="font-semibold">{title}</h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

function ProjectChip({ project, onRemove }: { project: Project; onRemove: () => void }) {
  return (
    <div className="group relative flex items-center gap-3 p-2 rounded-lg border bg-background">
      <div className="w-14 h-14 rounded-md bg-muted overflow-hidden shrink-0">
        {project.mainImage ? (
          <img src={mediaUrl(project.mainImage)} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full" style={{ backgroundColor: project.activity.color, opacity: 0.2 }} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium truncate">{project.title}</div>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:bg-destructive/10 rounded-md p-1.5"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
