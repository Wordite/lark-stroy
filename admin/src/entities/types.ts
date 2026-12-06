export interface Media {
  id: string
  url: string
  filename: string
  originalName: string
  mimeType: string
  size: number
}

export interface ProjectImage {
  id: string
  mediaId: string
  url: string
  order: number
  isMain: boolean
}

export interface ProjectCharacteristic {
  key: string
  value: string
}

export interface Project {
  id: string
  title: string
  slug: string
  description: string
  shortDescription: string | null
  activityId: string
  activity: Activity
  area: number | null
  city: string | null
  address: string | null
  latitude: number | null
  longitude: number | null
  completedAt: string | null
  characteristics: ProjectCharacteristic[]
  published: boolean
  previousImageId: string | null
  previousImage: Media | null
  createdAt: string
  updatedAt: string
  images: ProjectImage[]
  mainImage: string | null
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface Paginated<T> {
  items: T[]
  pagination: Pagination
}

export interface ActivityWhatWeBuildPoint {
  id: string
  text: string
  iconId: string | null
  iconUrl?: string | null
  order: number
}

export interface RealizationStep {
  number: string
  title: string
  description: string
}

export interface Activity {
  id: string
  title: string
  slug: string
  description: string
  color: string
  iconSvg: string | null
  iconWidth: number
  iconHeight: number
  order: number
  published: boolean
  realizationSteps: RealizationStep[]
  sliderMode: HomeBlockMode
  sliderLimit: number
  services: Service[]
  whatWeBuildPoints?: ActivityWhatWeBuildPoint[]
  manualProjects?: { projectId: string; order: number }[]
  _count?: { projects: number }
}

export interface Service {
  id: string
  activityId: string
  title: string
  slug: string
  description: string
  imageId: string | null
  image: Media | null
  order: number
  published: boolean
}

export interface News {
  id: string
  title: string
  slug: string
  excerpt: string | null
  content: string
  imageId: string | null
  image: Media | null
  published: boolean
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

export type LeadStatus = 'new' | 'in_progress' | 'done' | 'archived'

export interface Lead {
  id: string
  name: string
  phone: string
  email: string | null
  message: string | null
  source: string | null
  status: LeadStatus
  assignedToId: string | null
  assignedTo: { id: string; name: string; email: string } | null
  note: string | null
  createdAt: string
  updatedAt: string
}

export type HomeBlockMode = 'manual' | 'latest' | 'latest_by_category'

export interface HomeBlockAdmin {
  id: string
  key: string
  title: string | null
  subtitle: string | null
  mode: HomeBlockMode
  activityId: string | null
  limit: number
  newsId: string | null
  config: Record<string, unknown>
  manualProjects: { projectId: string; order: number }[]
}

export interface SocialLink {
  id: string
  name: string
  href: string
  iconSvg: string | null
  order: number
}

export interface FooterColumn {
  id: string
  title: string
  order: number
  links: FooterLink[]
}

export interface FooterLink {
  id: string
  columnId: string
  label: string
  href: string
  order: number
}
