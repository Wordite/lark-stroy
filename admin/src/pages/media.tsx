import { useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { confirmDialog } from '@/components/ui/confirm-dialog'
import { api } from '@/shared/api/client'
import { mediaUrl } from '@/shared/api/mediaUrl'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { MediaUploader } from '@/components/MediaUploader'
import {
  Image as ImageIcon, Trash2, Search, Database, FileType, Calendar, User, Hash, Trash,
} from 'lucide-react'

interface MediaItem {
  id: string
  filename: string
  originalName: string
  mimeType: string
  size: number
  url: string
  createdAt: string
  uploadedBy: { id: string; name: string; email: string } | null
  usedBy: number
}

interface MediaSummary {
  count: number
  totalBytes: number
}

function formatBytes(b: number): string {
  if (!b) return '0 Б'
  const units = ['Б', 'КБ', 'МБ', 'ГБ', 'ТБ']
  let i = 0
  let n = b
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024
    i++
  }
  return `${n.toFixed(n >= 100 ? 0 : 1)} ${units[i]}`
}

export function MediaPage() {
  const qc = useQueryClient()
  const list = useQuery({
    queryKey: ['media', 'list'],
    queryFn: () => api.get<MediaItem[]>('/media'),
  })
  const summary = useQuery({
    queryKey: ['media', 'summary'],
    queryFn: () => api.get<MediaSummary>('/media/summary'),
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.del(`/media/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['media'] })
      qc.invalidateQueries({ queryKey: ['dashboard', 'media-summary'] })
    },
  })
  const cleanOrphans = useMutation({
    mutationFn: () => api.del<{ deleted: number }>(`/media/orphans`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['media'] })
      qc.invalidateQueries({ queryKey: ['dashboard', 'media-summary'] })
    },
  })

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'used' | 'orphan'>('all')
  const [previewId, setPreviewId] = useState<string | null>(null)

  const items = useMemo(() => {
    const all = list.data ?? []
    return all.filter((m) => {
      if (filter === 'used' && m.usedBy === 0) return false
      if (filter === 'orphan' && m.usedBy > 0) return false
      if (search) {
        const q = search.toLowerCase()
        if (!m.originalName.toLowerCase().includes(q) && !m.filename.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [list.data, filter, search])

  const orphanCount = (list.data ?? []).filter((m) => m.usedBy === 0).length
  const previewItem = items.find((m) => m.id === previewId) ?? null

  const onDelete = async (id: string, name: string, isUsed: boolean) => {
    if (
      !(await confirmDialog({
        title: 'Удалить файл?',
        message: isUsed
          ? `«${name}» используется в проектах/новостях. После удаления связи разорвутся.`
          : `«${name}» будет удалён безвозвратно.`,
      }))
    )
      return
    try {
      await remove.mutateAsync(id)
      toast.success('Удалено')
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  const onCleanOrphans = async () => {
    if (orphanCount === 0) {
      toast.info('Неиспользуемых файлов нет')
      return
    }
    if (
      !(await confirmDialog({
        title: 'Очистить неиспользуемые?',
        message: `Будет удалено ${orphanCount} файл(ов), не привязанных ни к одному проекту, новости или направлению.`,
        confirmText: 'Очистить',
      }))
    )
      return
    try {
      const r = await cleanOrphans.mutateAsync()
      toast.success(`Удалено: ${r.deleted}`)
    } catch (e) {
      toast.error((e as Error).message)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Медиа</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Все загруженные изображения сайта.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onCleanOrphans} disabled={cleanOrphans.isPending}>
            <Trash className="h-4 w-4 mr-1.5" /> Очистить неиспользуемые
            {orphanCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] bg-destructive/10 text-destructive">
                {orphanCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={ImageIcon} label="Всего файлов" value={summary.data?.count ?? 0} />
        <StatCard icon={Database} label="Занято" value={formatBytes(summary.data?.totalBytes ?? 0)} />
        <StatCard
          icon={FileType}
          label="Используется"
          value={(list.data ?? []).filter((m) => m.usedBy > 0).length}
          accent="text-emerald-500 bg-emerald-500/10"
        />
        <StatCard
          icon={Trash}
          label="Не используется"
          value={orphanCount}
          accent={orphanCount > 0 ? 'text-amber-500 bg-amber-500/10' : 'text-muted-foreground bg-muted'}
        />
      </div>

      {/* Upload + filters */}
      <div className="rounded-xl border bg-card p-4 flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[16rem]">
          <Label>Поиск по имени файла</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="example.webp"
              className="pl-9"
            />
          </div>
        </div>
        <div>
          <Label>Фильтр</Label>
          <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
            <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все файлы</SelectItem>
              <SelectItem value="used">Только используемые</SelectItem>
              <SelectItem value="orphan">Только неиспользуемые</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="ml-auto">
          <Label className="block mb-1.5">Загрузить</Label>
          <MediaUploader
            label="Загрузить файлы"
            onUploaded={() => {
              qc.invalidateQueries({ queryKey: ['media'] })
              toast.success('Загружено')
            }}
          />
        </div>
      </div>

      {/* Grid */}
      {list.isLoading ? (
        <p>Загрузка...</p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border bg-card p-12 text-center text-sm text-muted-foreground">
          {search || filter !== 'all' ? 'По заданным условиям ничего не найдено.' : 'Файлов пока нет.'}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {items.map((m) => (
            <div
              key={m.id}
              className="group rounded-lg border bg-card overflow-hidden hover:border-primary/40 transition-colors flex flex-col"
            >
              <button
                type="button"
                onClick={() => setPreviewId(m.id)}
                className="relative aspect-square bg-muted overflow-hidden"
              >
                {m.mimeType.startsWith('image/') ? (
                  <img
                    src={mediaUrl(m.url) ?? ''}
                    alt={m.originalName}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    loading="lazy"
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    <FileType className="h-8 w-8" />
                  </div>
                )}
                {m.usedBy === 0 && (
                  <span className="absolute top-1 left-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 backdrop-blur-sm">
                    не используется
                  </span>
                )}
                {m.usedBy > 0 && (
                  <span className="absolute top-1 left-1 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-500 backdrop-blur-sm">
                    × {m.usedBy}
                  </span>
                )}
              </button>
              <div className="p-2 flex-1 flex flex-col">
                <div className="text-xs font-medium truncate" title={m.originalName}>{m.originalName}</div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{formatBytes(m.size)}</div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 text-destructive hover:bg-destructive/10 h-7"
                  onClick={() => onDelete(m.id, m.originalName, m.usedBy > 0)}
                >
                  <Trash2 className="h-3 w-3 mr-1" /> Удалить
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Preview overlay */}
      {previewItem && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewId(null)}
        >
          <div
            className="bg-card rounded-xl border max-w-3xl w-full overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-3 border-b">
              <div className="text-sm font-medium truncate flex-1">{previewItem.originalName}</div>
              <Button variant="ghost" size="sm" onClick={() => setPreviewId(null)}>Закрыть</Button>
            </div>
            <div className="flex-1 overflow-auto bg-muted/30 flex items-center justify-center p-3">
              {previewItem.mimeType.startsWith('image/') ? (
                <img src={mediaUrl(previewItem.url) ?? ''} alt={previewItem.originalName} className="max-w-full max-h-[60vh] object-contain" />
              ) : (
                <FileType className="h-16 w-16 text-muted-foreground" />
              )}
            </div>
            <div className="p-3 grid grid-cols-2 gap-2 text-xs border-t">
              <Detail icon={Hash} label="ID" value={previewItem.id} />
              <Detail icon={FileType} label="MIME" value={previewItem.mimeType} />
              <Detail icon={Database} label="Размер" value={formatBytes(previewItem.size)} />
              <Detail icon={Calendar} label="Загружен" value={new Date(previewItem.createdAt).toLocaleString('ru-RU')} />
              {previewItem.uploadedBy && (
                <Detail icon={User} label="Загрузил" value={previewItem.uploadedBy.name || previewItem.uploadedBy.email} />
              )}
              <Detail icon={Hash} label="URL" value={previewItem.url} mono />
            </div>
            <div className="p-3 border-t flex justify-end">
              <Button
                variant="destructive"
                size="sm"
                onClick={async () => {
                  await onDelete(previewItem.id, previewItem.originalName, previewItem.usedBy > 0)
                  setPreviewId(null)
                }}
              >
                <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Удалить файл
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  accent = 'text-primary bg-primary/10',
}: {
  icon: any
  label: string
  value: string | number
  accent?: string
}) {
  return (
    <div className="rounded-xl border bg-card p-4 flex items-center gap-3">
      <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${accent}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <div className="text-2xl font-bold tabular-nums">{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </div>
  )
}

function Detail({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon: any
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="flex items-start gap-2 min-w-0">
      <Icon className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
      <div className="min-w-0">
        <div className="text-muted-foreground text-[10px] uppercase tracking-wide">{label}</div>
        <div className={`truncate ${mono ? 'font-mono' : ''}`} title={value}>{value}</div>
      </div>
    </div>
  )
}
