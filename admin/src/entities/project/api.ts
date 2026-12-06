import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { Paginated, Project } from '../types'

export interface ProjectListParams {
  page?: number
  limit?: number
  search?: string
  activityId?: string
  year?: number
  city?: string
  areaMin?: number
  areaMax?: number
}

export interface ProjectInput {
  title: string
  slug?: string
  description: string
  shortDescription?: string
  activityId: string
  area?: number
  city?: string
  address?: string
  latitude?: number
  longitude?: number
  completedAt?: string
  characteristics?: { key: string; value: string }[]
  published?: boolean
  previousImageId?: string | null
  images?: { mediaId: string; order?: number; isMain?: boolean }[]
}

const KEY = ['projects']

export function useProjects(params: ProjectListParams = {}) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') qs.append(k, String(v))
  })
  return useQuery({
    queryKey: [...KEY, params],
    queryFn: () => api.get<Paginated<Project>>(`/projects/admin?${qs.toString()}`),
  })
}

export function useProject(id: string | null) {
  return useQuery({
    queryKey: [...KEY, id],
    queryFn: () => api.get<Project>(`/projects/${id}`),
    enabled: !!id,
  })
}

export function useCreateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: ProjectInput) => api.post<Project>('/projects', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useUpdateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: ProjectInput & { id: string }) =>
      api.put<Project>(`/projects/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeleteProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/projects/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
