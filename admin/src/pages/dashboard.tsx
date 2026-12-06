import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import {
  Building2, Inbox, Newspaper, Briefcase, FileText, Image as ImageIcon,
  Layers, Users, ArrowUpRight, Phone, Clock, CheckCircle2, AlertCircle,
} from 'lucide-react'
import { api } from '@/shared/api/client'
import { mediaUrl } from '@/shared/api/mediaUrl'
import type { Paginated, Project, Lead, News } from '@/entities/types'
import { usePermissions } from '@/contexts/PermissionContext'

interface MediaSummary {
  count: number
  totalBytes: number
}

interface ActivityItem {
  id: string
  title: string
  _count?: { projects: number }
}

export function DashboardPage() {
  const { permissions } = usePermissions()
  const userName = permissions?.userName || 'Администратор'

  const projects = useQuery({
    queryKey: ['dashboard', 'projects'],
    queryFn: () => api.get<Paginated<Project>>('/projects/admin?limit=5'),
  })
  const leadsAll = useQuery({
    queryKey: ['dashboard', 'leads-all'],
    queryFn: () => api.get<Paginated<Lead>>('/leads?limit=5'),
  })
  const leadsNew = useQuery({
    queryKey: ['dashboard', 'leads-new'],
    queryFn: () => api.get<Paginated<Lead>>('/leads?status=new&limit=1'),
  })
  const leadsInProgress = useQuery({
    queryKey: ['dashboard', 'leads-progress'],
    queryFn: () => api.get<Paginated<Lead>>('/leads?status=in_progress&limit=1'),
  })
  const leadsDone = useQuery({
    queryKey: ['dashboard', 'leads-done'],
    queryFn: () => api.get<Paginated<Lead>>('/leads?status=done&limit=1'),
  })
  const news = useQuery({
    queryKey: ['dashboard', 'news'],
    queryFn: () => api.get<Paginated<News>>('/news/admin?limit=5'),
  })
  const activities = useQuery({
    queryKey: ['dashboard', 'activities'],
    queryFn: () => api.get<ActivityItem[]>('/activities/admin'),
  })
  const media = useQuery({
    queryKey: ['dashboard', 'media-summary'],
    queryFn: () => api.get<MediaSummary>('/media/summary').catch(() => ({ count: 0, totalBytes: 0 })),
  })

  const stats = [
    {
      name: 'Проекты',
      value: projects.data?.pagination.total ?? 0,
      icon: Building2,
      href: '/projects',
      accent: 'text-sky-500 bg-sky-500/10 ring-sky-500/20',
    },
    {
      name: 'Новые заявки',
      value: leadsNew.data?.pagination.total ?? 0,
      icon: AlertCircle,
      href: '/leads',
      accent: 'text-amber-500 bg-amber-500/10 ring-amber-500/20',
      pulse: (leadsNew.data?.pagination.total ?? 0) > 0,
    },
    {
      name: 'В работе',
      value: leadsInProgress.data?.pagination.total ?? 0,
      icon: Clock,
      href: '/leads',
      accent: 'text-blue-500 bg-blue-500/10 ring-blue-500/20',
    },
    {
      name: 'Завершённые',
      value: leadsDone.data?.pagination.total ?? 0,
      icon: CheckCircle2,
      href: '/leads',
      accent: 'text-emerald-500 bg-emerald-500/10 ring-emerald-500/20',
    },
    {
      name: 'Новости',
      value: news.data?.pagination.total ?? 0,
      icon: Newspaper,
      href: '/news',
      accent: 'text-purple-500 bg-purple-500/10 ring-purple-500/20',
    },
    {
      name: 'Направления',
      value: activities.data?.length ?? 0,
      icon: Briefcase,
      href: '/activities',
      accent: 'text-rose-500 bg-rose-500/10 ring-rose-500/20',
    },
  ]

  const shortcuts = [
    { name: 'Главная сайта', icon: Layers, href: '/content/home' },
    { name: 'Контент направлений', icon: Briefcase, href: '/content/activities' },
    { name: 'Общие настройки', icon: FileText, href: '/content/general' },
    { name: 'Страницы', icon: FileText, href: '/pages' },
    { name: 'Медиа', icon: ImageIcon, href: '/media' },
    { name: 'Пользователи', icon: Users, href: '/users' },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Дашборд</h1>
        <p className="text-muted-foreground mt-1">Добро пожаловать, {userName} — обзор сайта в одном месте.</p>
      </div>

      {/* Stat tiles */}
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <Link
            key={s.name}
            to={s.href}
            className={`group relative rounded-xl border bg-card p-4 ring-1 ${s.accent} hover:shadow-md transition-all`}
          >
            <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${s.accent}`}>
              <s.icon className="h-5 w-5" />
              {s.pulse && (
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
              )}
            </div>
            <div className="mt-3 text-3xl font-bold tabular-nums">{s.value}</div>
            <div className="text-xs text-muted-foreground mt-0.5 flex items-center justify-between">
              <span>{s.name}</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </Link>
        ))}
      </div>

      {/* Two columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Latest leads */}
        <div className="lg:col-span-2 rounded-xl border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b bg-muted/30 flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2">
              <Inbox className="h-4 w-4" /> Последние заявки
            </h2>
            <Link to="/leads" className="text-xs text-primary hover:underline">Все заявки →</Link>
          </div>
          <div className="divide-y">
            {leadsAll.isLoading ? (
              <div className="p-4 text-sm text-muted-foreground">Загрузка...</div>
            ) : (leadsAll.data?.items ?? []).length === 0 ? (
              <div className="p-6 text-sm text-muted-foreground text-center">Заявок пока нет.</div>
            ) : (
              (leadsAll.data?.items ?? []).slice(0, 5).map((l) => (
                <Link
                  key={l.id}
                  to="/leads"
                  className="flex items-center gap-3 p-3 hover:bg-muted/40 transition"
                >
                  <div
                    className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                      l.status === 'new' ? 'bg-amber-500' :
                      l.status === 'in_progress' ? 'bg-blue-500' :
                      l.status === 'done' ? 'bg-emerald-500' : 'bg-muted-foreground'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{l.name}</div>
                    <div className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
                      <Phone className="h-3 w-3" /> {l.phone}
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground shrink-0">
                    {new Date(l.createdAt).toLocaleDateString('ru-RU')}
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Storage + recent projects */}
        <div className="space-y-5">
          <div className="rounded-xl border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b bg-muted/30 flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <ImageIcon className="h-4 w-4" /> Хранилище
              </h2>
              <Link to="/media" className="text-xs text-primary hover:underline">Управление →</Link>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-2xl font-bold tabular-nums">{media.data?.count ?? 0}</div>
                  <div className="text-xs text-muted-foreground">медиа-файлов</div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold tabular-nums">{formatBytes(media.data?.totalBytes ?? 0)}</div>
                  <div className="text-xs text-muted-foreground">занято</div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b bg-muted/30 flex items-center justify-between">
              <h2 className="font-semibold flex items-center gap-2">
                <Building2 className="h-4 w-4" /> Свежие проекты
              </h2>
              <Link to="/projects" className="text-xs text-primary hover:underline">Все →</Link>
            </div>
            <div className="divide-y">
              {(projects.data?.items ?? []).slice(0, 4).map((p) => (
                <div key={p.id} className="flex items-center gap-3 p-3">
                  <div className="h-9 w-9 rounded bg-muted overflow-hidden shrink-0">
                    {p.mainImage && (
                      <img src={mediaUrl(p.mainImage) ?? ''} alt="" className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{p.title}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {p.activity?.title ?? '—'}
                    </div>
                  </div>
                </div>
              ))}
              {(projects.data?.items ?? []).length === 0 && (
                <div className="p-4 text-xs text-muted-foreground text-center">Нет проектов</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Shortcuts */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Быстрые ссылки</h2>
        <div className="grid gap-2 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {shortcuts.map((s) => (
            <Link
              key={s.name}
              to={s.href}
              className="rounded-lg border bg-card p-3 hover:bg-accent transition-colors flex items-center gap-2"
            >
              <s.icon className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium text-sm">{s.name}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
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
