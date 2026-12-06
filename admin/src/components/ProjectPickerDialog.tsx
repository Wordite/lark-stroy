import { useState, useMemo } from 'react'
import { useProjects } from '@/entities/project/api'
import { useActivities } from '@/entities/activity/api'
import type { Project } from '@/entities/types'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ProjectCard } from './ProjectCard'
import { Search, X, Check } from 'lucide-react'

interface ProjectPickerDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  selectedIds: string[]
  onConfirm: (ids: string[]) => void
}

export function ProjectPickerDialog({ open, onOpenChange, selectedIds, onConfirm }: ProjectPickerDialogProps) {
  const [search, setSearch] = useState('')
  const [activityId, setActivityId] = useState<string>('all')
  const [pending, setPending] = useState<string[]>(selectedIds)

  const { data: activities = [] } = useActivities()
  const { data, isLoading } = useProjects({ limit: 200 })

  const filtered = useMemo(() => {
    const items = data?.items ?? []
    return items.filter((p) => {
      if (activityId !== 'all' && p.activityId !== activityId) return false
      if (search.trim() && !p.title.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [data, activityId, search])

  const toggle = (id: string) => {
    setPending((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const handleOpen = (v: boolean) => {
    if (v) setPending(selectedIds)
    onOpenChange(v)
  }

  const confirm = () => {
    onConfirm(pending)
    onOpenChange(false)
  }

  const selectedProjects: Project[] = useMemo(() => {
    const items = data?.items ?? []
    return pending
      .map((id) => items.find((p) => p.id === id))
      .filter((p): p is Project => Boolean(p))
  }, [data, pending])

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-6xl max-h-[90vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b">
          <DialogTitle className="text-xl">Выбор проектов</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Выбрано: {pending.length}{pending.length > 0 && ' проект(ов)'}
          </p>
        </DialogHeader>

        <div className="px-6 py-4 border-b bg-muted/30 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[16rem]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Поиск по названию..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={activityId} onValueChange={setActivityId}>
            <SelectTrigger className="w-[14rem]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все направления</SelectItem>
              {activities.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {(search || activityId !== 'all') && (
            <Button variant="ghost" size="sm" onClick={() => { setSearch(''); setActivityId('all') }}>
              <X className="h-4 w-4 mr-1" /> Сбросить
            </Button>
          )}
        </div>

        {selectedProjects.length > 0 && (
          <div className="px-6 py-3 border-b bg-primary/5">
            <div className="text-xs font-medium text-muted-foreground mb-2">Выбранные проекты</div>
            <div className="flex flex-wrap gap-2">
              {selectedProjects.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary text-primary-foreground text-xs font-medium"
                >
                  {p.title}
                  <button
                    type="button"
                    onClick={() => toggle(p.id)}
                    className="hover:bg-white/20 rounded-full p-0.5"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {isLoading ? (
            <p className="text-center text-muted-foreground py-8">Загрузка...</p>
          ) : filtered.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Ничего не найдено</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((p) => (
                <ProjectCard
                  key={p.id}
                  project={p}
                  selected={pending.includes(p.id)}
                  onClick={() => toggle(p.id)}
                />
              ))}
            </div>
          )}
        </div>

        <DialogFooter className="px-6 py-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button onClick={confirm}>
            <Check className="h-4 w-4 mr-2" /> Применить ({pending.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
