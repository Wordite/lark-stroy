import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useHomeBlocks, useUpdateHomeBlock, type HomeBlockUpdate } from '@/entities/home-content/api'
import { useActivities } from '@/entities/activity/api'
import { useNewsList } from '@/entities/news/api'
import { useProjects } from '@/entities/project/api'
import type { HomeBlockAdmin, HomeBlockMode, Project } from '@/entities/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ProjectPickerDialog } from '@/components/ProjectPickerDialog'
import { mediaUrl } from '@/shared/api/mediaUrl'
import {
  Sparkles,
  Building2,
  ArrowLeftRight,
  Trophy,
  Save,
  Layers,
  Newspaper,
  Hash,
  Pencil,
  X,
  Heart,
  Route,
  Plus,
  AlertTriangle,
  type LucideIcon,
} from 'lucide-react'

interface BlockMeta {
  title: string
  description: string
  Icon: LucideIcon
  accent: string
  ring: string
}

const BLOCK_META: Record<string, BlockMeta> = {
  hero: {
    title: 'Главный экран (Hero)',
    description: 'Слайдер на первом экране. Источник — последние проекты или ручной выбор.',
    Icon: Sparkles,
    accent: 'text-amber-500 bg-amber-500/10',
    ring: 'ring-amber-500/20',
  },
  what_we_build: {
    title: 'Что мы строим',
    description: 'Первый слайд — выбранная новость, далее — карточки проектов.',
    Icon: Building2,
    accent: 'text-sky-500 bg-sky-500/10',
    ring: 'ring-sky-500/20',
  },
  before_after: {
    title: 'До / После',
    description: 'Пары "до/после" из проектов с заполненным полем «Изображение До».',
    Icon: ArrowLeftRight,
    accent: 'text-emerald-500 bg-emerald-500/10',
    ring: 'ring-emerald-500/20',
  },
  realization: {
    title: 'Реализация',
    description: 'Лента из ровно 3 реализованных проектов под секцией «Этапы».',
    Icon: Trophy,
    accent: 'text-rose-500 bg-rose-500/10',
    ring: 'ring-rose-500/20',
  },
  our_mission: {
    title: 'Наша миссия',
    description: 'Заголовок, миссия и метрики (можно считать автоматически из проектов).',
    Icon: Heart,
    accent: 'text-pink-500 bg-pink-500/10',
    ring: 'ring-pink-500/20',
  },
  realization_road: {
    title: 'Этапы реализации (5 шагов)',
    description: 'Дорожная карта реализации проекта на главной.',
    Icon: Route,
    accent: 'text-indigo-500 bg-indigo-500/10',
    ring: 'ring-indigo-500/20',
  },
}

const MODE_META: Record<HomeBlockMode, { label: string; description: string }> = {
  latest: { label: 'Последние проекты', description: 'Автоматически выводятся самые свежие по дате завершения.' },
  latest_by_category: { label: 'Последние из направления', description: 'Автоматически из выбранного направления.' },
  manual: { label: 'Ручной выбор', description: 'Полный контроль — выбираете проекты вручную.' },
}

const BLOCK_ORDER = ['hero', 'what_we_build', 'before_after', 'realization', 'our_mission', 'realization_road']

const FIXED_LIMITS: Record<string, number> = { realization: 3 }

export function HomeContentPage() {
  const { data = [], isLoading } = useHomeBlocks()

  const sorted = [...data].sort((a, b) => {
    const ai = BLOCK_ORDER.indexOf(a.key)
    const bi = BLOCK_ORDER.indexOf(b.key)
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi)
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Главная страница</h1>
        <p className="text-muted-foreground mt-1">
          Настройка блоков в том же порядке, в котором они отображаются на сайте.
        </p>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Загрузка...</p>
      ) : (
        <div className="space-y-5">
          {sorted.map((b) =>
            b.key === 'our_mission' ? (
              <OurMissionEditor key={b.key} block={b} />
            ) : b.key === 'realization_road' ? (
              <RealizationRoadEditor key={b.key} block={b} />
            ) : (
              <BlockEditor key={b.key} block={b} />
            )
          )}
        </div>
      )}
    </div>
  )
}

function BlockEditor({ block }: { block: HomeBlockAdmin }) {
  const meta = BLOCK_META[block.key] ?? {
    title: block.key,
    description: '',
    Icon: Layers,
    accent: 'text-foreground bg-muted',
    ring: 'ring-border',
  }
  const Icon = meta.Icon

  const { data: activities = [] } = useActivities()
  const { data: newsData } = useNewsList(1, 100)
  const { data: projectsData } = useProjects({ limit: 200 })
  const update = useUpdateHomeBlock()

  const isFixedRealization = block.key === 'realization'
  const isBeforeAfter = block.key === 'before_after'
  const fixedLimit = FIXED_LIMITS[block.key]

  const [form, setForm] = useState<HomeBlockUpdate>({
    title: block.title ?? '',
    subtitle: block.subtitle ?? '',
    mode: isFixedRealization ? 'manual' : block.mode,
    activityId: block.activityId,
    limit: fixedLimit ?? block.limit,
    newsId: block.newsId,
    manualProjects: block.manualProjects,
  })
  const [pickerOpen, setPickerOpen] = useState(false)

  useEffect(() => {
    setForm({
      title: block.title ?? '',
      subtitle: block.subtitle ?? '',
      mode: isFixedRealization ? 'manual' : block.mode,
      activityId: block.activityId,
      limit: fixedLimit ?? block.limit,
      newsId: block.newsId,
      manualProjects: block.manualProjects,
    })
  }, [block, isFixedRealization, fixedLimit])

  const save = async () => {
    if (isFixedRealization && (form.manualProjects?.length ?? 0) !== 3) {
      toast.error('Выберите ровно 3 проекта для блока «Реализация»')
      return
    }
    try {
      await update.mutateAsync({ key: block.key, ...form })
      toast.success('Сохранено')
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  const selectedIds = (form.manualProjects ?? []).map((m) => m.projectId)
  const selectedProjects: Project[] = selectedIds
    .map((id) => projectsData?.items.find((p) => p.id === id))
    .filter((p): p is Project => Boolean(p))

  const onPickerConfirm = (ids: string[]) => {
    const trimmed = isFixedRealization ? ids.slice(0, 3) : ids
    setForm({
      ...form,
      manualProjects: trimmed.map((projectId, order) => ({ projectId, order })),
    })
  }

  const removeProject = (id: string) => {
    const list = (form.manualProjects ?? []).filter((m) => m.projectId !== id)
    setForm({ ...form, manualProjects: list.map((m, i) => ({ ...m, order: i })) })
  }

  const selectedNews = newsData?.items.find((n) => n.id === form.newsId)

  return (
    <div className={`rounded-xl border bg-card overflow-hidden ring-1 ${meta.ring}`}>
      <div className="px-5 py-4 flex items-center justify-between border-b bg-muted/30">
        <div className="flex items-center gap-3">
          <div className={`h-11 w-11 rounded-lg flex items-center justify-center ${meta.accent}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold leading-tight">{meta.title}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{meta.description}</p>
          </div>
        </div>
        <Button onClick={save} disabled={update.isPending}>
          <Save className="h-4 w-4 mr-2" />
          {update.isPending ? 'Сохранение...' : 'Сохранить'}
        </Button>
      </div>

      <div className="p-5 space-y-5">
        {isBeforeAfter && (
          <div className="flex gap-2 p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 text-xs">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            <span className="text-muted-foreground">
              Здесь отображаются только проекты с заполненным полем «Изображение До».
              Чтобы добавить проект в этот блок — откройте его карточку и укажите фотографию «До».
            </span>
          </div>
        )}
        {block.key !== 'hero' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className={isFixedRealization ? 'md:col-span-3' : 'md:col-span-2'}>
              <Label className="flex items-center gap-1.5 mb-1.5"><Pencil className="h-3.5 w-3.5" /> Заголовок</Label>
              <Input
                value={form.title ?? ''}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Например: Что мы строим"
              />
            </div>
            {!isFixedRealization && (
              <div>
                <Label className="flex items-center gap-1.5 mb-1.5"><Hash className="h-3.5 w-3.5" /> Количество слайдов</Label>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  value={form.limit ?? 6}
                  onChange={(e) => setForm({ ...form, limit: Number(e.target.value) })}
                />
              </div>
            )}
          </div>
        )}

        {block.key === 'hero' && !isFixedRealization && (
          <div>
            <Label className="flex items-center gap-1.5 mb-1.5"><Hash className="h-3.5 w-3.5" /> Количество слайдов</Label>
            <Input
              type="number"
              min={1}
              max={20}
              value={form.limit ?? 6}
              onChange={(e) => setForm({ ...form, limit: Number(e.target.value) })}
              className="md:w-48"
            />
          </div>
        )}

        {!isFixedRealization && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(['latest', 'latest_by_category', 'manual'] as HomeBlockMode[]).map((mode) => {
              const isActive = form.mode === mode
              const m = MODE_META[mode]
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setForm({ ...form, mode })}
                  className={`text-left p-3.5 rounded-lg border transition-all ${
                    isActive
                      ? 'border-primary bg-primary/5 ring-2 ring-primary/30'
                      : 'border-border hover:border-primary/40 hover:bg-muted/40'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                        isActive ? 'border-primary' : 'border-muted-foreground/40'
                      }`}
                    >
                      {isActive && <div className="h-2 w-2 rounded-full bg-primary" />}
                    </div>
                    <span className="font-medium text-sm">{m.label}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5 ml-6">{m.description}</p>
                </button>
              )
            })}
          </div>
        )}

        {form.mode === 'latest_by_category' && (
          <div className="rounded-lg border bg-muted/30 p-4">
            <Label className="flex items-center gap-1.5 mb-2"><Layers className="h-3.5 w-3.5" /> Направление</Label>
            <Select
              value={form.activityId ?? ''}
              onValueChange={(v) => setForm({ ...form, activityId: v })}
            >
              <SelectTrigger><SelectValue placeholder="Выберите направление" /></SelectTrigger>
              <SelectContent>
                {activities.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded"
                        style={{ backgroundColor: a.color }}
                      />
                      {a.title}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {block.key === 'what_we_build' && (
          <div className="rounded-lg border bg-muted/30 p-4">
            <Label className="flex items-center gap-1.5 mb-2"><Newspaper className="h-3.5 w-3.5" /> Первый слайд — новость</Label>
            <Select
              value={form.newsId ?? 'none'}
              onValueChange={(v) => setForm({ ...form, newsId: v === 'none' ? null : v })}
            >
              <SelectTrigger><SelectValue placeholder="Без новости" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Без новости</SelectItem>
                {(newsData?.items ?? []).map((n) => (
                  <SelectItem key={n.id} value={n.id}>{n.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedNews && selectedNews.image?.url && (
              <div className="mt-3 flex items-center gap-3 p-2 rounded-md bg-background border">
                <img
                  src={mediaUrl(selectedNews.image.url)}
                  alt=""
                  className="w-16 h-16 rounded object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{selectedNews.title}</div>
                  {selectedNews.excerpt && (
                    <div className="text-xs text-muted-foreground line-clamp-2">{selectedNews.excerpt}</div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {(form.mode === 'manual' || isFixedRealization) && (
          <div className="rounded-lg border bg-muted/30 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5" />
                {isFixedRealization
                  ? `Выбрано проектов: ${selectedProjects.length} / 3`
                  : `Выбранные проекты (${selectedProjects.length})`}
              </Label>
              <Button variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
                <Pencil className="h-3.5 w-3.5 mr-1.5" />
                {selectedProjects.length > 0 ? 'Изменить выбор' : 'Выбрать проекты'}
              </Button>
            </div>

            {selectedProjects.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground border-2 border-dashed rounded-lg">
                {isFixedRealization
                  ? 'Выберите ровно 3 проекта для блока «Реализация».'
                  : 'Проекты не выбраны. Нажмите «Выбрать проекты» чтобы открыть каталог.'}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {selectedProjects.map((p) => (
                  <SelectedProjectChip
                    key={p.id}
                    project={p}
                    onRemove={() => removeProject(p.id)}
                    warnNoPrevious={isBeforeAfter && !p.previousImageId}
                  />
                ))}
              </div>
            )}

            <ProjectPickerDialog
              open={pickerOpen}
              onOpenChange={setPickerOpen}
              selectedIds={selectedIds}
              onConfirm={onPickerConfirm}
            />
          </div>
        )}
      </div>
    </div>
  )
}

function SelectedProjectChip({
  project,
  onRemove,
  warnNoPrevious = false,
}: {
  project: Project
  onRemove: () => void
  warnNoPrevious?: boolean
}) {
  return (
    <div
      className={`group relative flex items-center gap-3 p-2 rounded-lg border bg-background transition-colors ${
        warnNoPrevious ? 'border-amber-500/50 bg-amber-500/5' : 'hover:border-destructive/40'
      }`}
    >
      <div className="w-14 h-14 rounded-md bg-muted overflow-hidden shrink-0">
        {project.mainImage ? (
          <img src={mediaUrl(project.mainImage)} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full" style={{ backgroundColor: project.activity.color, opacity: 0.2 }} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium truncate">{project.title}</div>
        {warnNoPrevious ? (
          <div className="text-xs text-amber-600 dark:text-amber-400 inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3 w-3" />
            Укажите фотографию «До»
          </div>
        ) : (
          <div className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: project.activity.color }} />
            {project.activity.title}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:bg-destructive/10 rounded-md p-1.5"
        title="Удалить"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

interface MetricInput {
  mode: 'manual' | 'auto-count' | 'auto-area'
  value: string
  label: string
}

interface OurMissionConfig {
  title?: string
  subtitle?: string
  missionTitle?: string
  missionText?: string
  metrics?: MetricInput[]
}

const METRIC_MODE_LABEL: Record<MetricInput['mode'], string> = {
  manual: 'Ручное число',
  'auto-count': 'Авто: кол-во проектов',
  'auto-area': 'Авто: сумма площадей (м²)',
}

function OurMissionEditor({ block }: { block: HomeBlockAdmin }) {
  const meta = BLOCK_META.our_mission
  const Icon = meta.Icon
  const update = useUpdateHomeBlock()

  const initial = (block.config ?? {}) as OurMissionConfig
  const [config, setConfig] = useState<OurMissionConfig>({
    title: initial.title ?? block.title ?? '',
    subtitle: initial.subtitle ?? '',
    missionTitle: initial.missionTitle ?? 'Наша миссия',
    missionText: initial.missionText ?? '',
    metrics: (initial.metrics ?? [
      { mode: 'auto-count', value: '+', label: 'объектов' },
      { mode: 'auto-area', value: ' м²', label: 'построено' },
      { mode: 'manual', value: '14 лет', label: 'на рынке' },
      { mode: 'manual', value: '50+', label: 'специалистов' },
    ]).map((m: any) => ({
      mode: m.mode ?? 'manual',
      value: m.value != null ? String(m.value) + (m.suffix ?? '') : '',
      label: m.label ?? '',
    })),
  })

  useEffect(() => {
    const c = (block.config ?? {}) as OurMissionConfig
    setConfig({
      title: c.title ?? block.title ?? '',
      subtitle: c.subtitle ?? '',
      missionTitle: c.missionTitle ?? 'Наша миссия',
      missionText: c.missionText ?? '',
      metrics: (c.metrics ?? []).map((m: any) => ({
        mode: m.mode ?? 'manual',
        value: m.value != null ? String(m.value) + (m.suffix ?? '') : '',
        label: m.label ?? '',
      })),
    })
  }, [block])

  const updateMetric = (idx: number, patch: Partial<MetricInput>) => {
    setConfig({
      ...config,
      metrics: (config.metrics ?? []).map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    })
  }

  const removeMetric = (idx: number) => {
    setConfig({ ...config, metrics: (config.metrics ?? []).filter((_, i) => i !== idx) })
  }

  const addMetric = () => {
    setConfig({
      ...config,
      metrics: [...(config.metrics ?? []), { mode: 'manual', value: '', label: '' }],
    })
  }

  const save = async () => {
    try {
      await update.mutateAsync({
        key: block.key,
        title: config.title,
        config: config as any,
      })
      toast.success('Сохранено')
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  return (
    <div className={`rounded-xl border bg-card overflow-hidden ring-1 ${meta.ring}`}>
      <div className="px-5 py-4 flex items-center justify-between border-b bg-muted/30">
        <div className="flex items-center gap-3">
          <div className={`h-11 w-11 rounded-lg flex items-center justify-center ${meta.accent}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold leading-tight">{meta.title}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{meta.description}</p>
          </div>
        </div>
        <Button onClick={save} disabled={update.isPending}>
          <Save className="h-4 w-4 mr-2" />
          {update.isPending ? 'Сохранение...' : 'Сохранить'}
        </Button>
      </div>

      <div className="p-5 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="mb-1.5 block">Главный заголовок</Label>
            <Input value={config.title ?? ''} onChange={(e) => setConfig({ ...config, title: e.target.value })} />
          </div>
          <div>
            <Label className="mb-1.5 block">Подзаголовок (под главным)</Label>
            <Textarea
              rows={2}
              value={config.subtitle ?? ''}
              onChange={(e) => setConfig({ ...config, subtitle: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label className="mb-1.5 block">Заголовок «Наша миссия»</Label>
            <Input
              value={config.missionTitle ?? ''}
              onChange={(e) => setConfig({ ...config, missionTitle: e.target.value })}
            />
          </div>
          <div>
            <Label className="mb-1.5 block">Текст миссии</Label>
            <Textarea
              rows={4}
              value={config.missionText ?? ''}
              onChange={(e) => setConfig({ ...config, missionText: e.target.value })}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <Label>Метрики</Label>
            <Button variant="outline" size="sm" onClick={addMetric}>
              <Plus className="h-3.5 w-3.5 mr-1" /> Добавить
            </Button>
          </div>
          <div className="space-y-2">
            {(config.metrics ?? []).map((m, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-end p-2 rounded-md border bg-background">
                <div className="col-span-3">
                  <Label className="text-xs">Режим</Label>
                  <Select value={m.mode} onValueChange={(v) => updateMetric(i, { mode: v as MetricInput['mode'] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(METRIC_MODE_LABEL).map(([k, l]) => (
                        <SelectItem key={k} value={k}>{l}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-4">
                  <Label className="text-xs">Значение</Label>
                  <Input
                    value={m.value}
                    onChange={(e) => updateMetric(i, { value: e.target.value })}
                    placeholder={m.mode === 'manual' ? '14 лет' : ' м² (приставится к авто-числу)'}
                  />
                </div>
                <div className="col-span-4">
                  <Label className="text-xs">Подпись</Label>
                  <Input value={m.label} onChange={(e) => updateMetric(i, { label: e.target.value })} />
                </div>
                <div className="col-span-1 flex justify-end">
                  <Button variant="ghost" size="icon" onClick={() => removeMetric(i)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

interface RoadStep {
  number: string
  title: string
  description: string
}

function RealizationRoadEditor({ block }: { block: HomeBlockAdmin }) {
  const meta = BLOCK_META.realization_road
  const Icon = meta.Icon
  const update = useUpdateHomeBlock()

  const initial = ((block.config ?? {}) as { steps?: RoadStep[] }).steps ?? []
  const padded: RoadStep[] = Array.from({ length: 5 }, (_, i) => initial[i] ?? {
    number: String(i + 1).padStart(2, '0'),
    title: '',
    description: '',
  })

  const [steps, setSteps] = useState<RoadStep[]>(padded)

  useEffect(() => {
    const cfg = (block.config ?? {}) as { steps?: RoadStep[] }
    const arr = cfg.steps ?? []
    setSteps(Array.from({ length: 5 }, (_, i) => arr[i] ?? {
      number: String(i + 1).padStart(2, '0'),
      title: '',
      description: '',
    }))
  }, [block])

  const setStep = (idx: number, patch: Partial<RoadStep>) => {
    setSteps(steps.map((s, i) => (i === idx ? { ...s, ...patch } : s)))
  }

  const save = async () => {
    try {
      const numbered = steps.map((s, i) => ({ ...s, number: String(i + 1).padStart(2, '0') }))
      await update.mutateAsync({ key: block.key, config: { steps: numbered } as any })
      toast.success('Сохранено')
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  return (
    <div className={`rounded-xl border bg-card overflow-hidden ring-1 ${meta.ring}`}>
      <div className="px-5 py-4 flex items-center justify-between border-b bg-muted/30">
        <div className="flex items-center gap-3">
          <div className={`h-11 w-11 rounded-lg flex items-center justify-center ${meta.accent}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold leading-tight">{meta.title}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{meta.description}</p>
          </div>
        </div>
        <Button onClick={save} disabled={update.isPending}>
          <Save className="h-4 w-4 mr-2" />
          {update.isPending ? 'Сохранение...' : 'Сохранить'}
        </Button>
      </div>

      <div className="p-5 grid gap-3 md:grid-cols-2">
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
              <Textarea
                rows={2}
                value={s.description}
                onChange={(e) => setStep(i, { description: e.target.value })}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
