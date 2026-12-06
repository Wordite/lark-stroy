import type { Project } from '@/entities/types'
import { mediaUrl } from '@/shared/api/mediaUrl'
import { Check, Eye, EyeOff, MapPin, Calendar, Ruler } from 'lucide-react'

interface ProjectCardProps {
  project: Project
  selected?: boolean
  onClick?: () => void
  actions?: React.ReactNode
  className?: string
}

export function ProjectCard({ project, selected, onClick, actions, className = '' }: ProjectCardProps) {
  const completedYear = project.completedAt ? new Date(project.completedAt).getFullYear() : null
  const interactive = Boolean(onClick)

  return (
    <div
      onClick={onClick}
      className={`group relative rounded-xl border overflow-hidden bg-card transition-all duration-200 ${
        interactive ? 'cursor-pointer hover:shadow-lg hover:-translate-y-0.5' : ''
      } ${selected ? 'ring-2 ring-primary border-primary' : 'hover:border-primary/40'} ${className}`}
    >
      <div className="aspect-[16/10] bg-muted relative overflow-hidden">
        {project.mainImage ? (
          <img
            src={mediaUrl(project.mainImage)}
            alt={project.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground/40">
            <span className="text-xs">Нет изображения</span>
          </div>
        )}

        <div
          className="absolute top-2 left-2 flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold backdrop-blur-md bg-black/50 text-white"
          style={{ borderLeft: `3px solid ${project.activity.color}` }}
        >
          {project.activity.iconSvg && (
            <span
              className="w-3.5 h-3.5 [&_svg]:w-full [&_svg]:h-full"
              style={{ color: project.activity.color }}
              dangerouslySetInnerHTML={{ __html: project.activity.iconSvg }}
            />
          )}
          <span className="truncate max-w-[10rem]">{project.activity.title}</span>
        </div>

        {!project.published && (
          <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-black/60 text-amber-300 backdrop-blur-md">
            <EyeOff className="h-3 w-3" /> Скрыт
          </div>
        )}
        {project.published && !selected && (
          <div className="absolute top-12 left-2 flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-black/60 text-emerald-300 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity">
            <Eye className="h-3 w-3" /> Опубликован
          </div>
        )}

        {selected && (
          <div className="absolute top-2 right-2 h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg">
            <Check className="h-4 w-4" />
          </div>
        )}
      </div>

      <div className="p-3.5 space-y-2">
        <h3 className="font-semibold text-sm leading-snug line-clamp-2 min-h-[2.5em]">{project.title}</h3>

        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {project.area && (
            <span className="inline-flex items-center gap-1">
              <Ruler className="h-3 w-3" /> {project.area.toLocaleString('ru-RU')} м²
            </span>
          )}
          {project.city && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {project.city}
            </span>
          )}
          {completedYear && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" /> {completedYear}
            </span>
          )}
        </div>

        {actions && <div className="flex gap-1.5 pt-1.5">{actions}</div>}
      </div>
    </div>
  )
}
