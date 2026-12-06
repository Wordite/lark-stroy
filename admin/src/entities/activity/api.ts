import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { Activity, ActivityWhatWeBuildPoint, HomeBlockMode, RealizationStep } from '../types'

const KEY = ['activities']

export function useActivities() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => api.get<Activity[]>('/activities/admin'),
  })
}

export function useActivityBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: [...KEY, 'slug', slug],
    queryFn: () => api.get<Activity>(`/activities/admin/slug/${slug}`),
    enabled: Boolean(slug),
  })
}

export function useCreateActivity() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Partial<Activity>) => api.post<Activity>('/activities', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useUpdateActivity() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<Activity> & { id: string }) =>
      api.put<Activity>(`/activities/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export interface ActivityContentUpdate {
  whatWeBuildPoints?: Pick<ActivityWhatWeBuildPoint, 'text' | 'iconId' | 'order'>[]
  realizationSteps?: RealizationStep[]
  sliderMode?: HomeBlockMode
  sliderLimit?: number
  sliderManualProjects?: { projectId: string; order?: number }[]
}

export function useUpdateActivityContent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: ActivityContentUpdate & { id: string }) =>
      api.put<Activity>(`/activities/${id}/content`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeleteActivity() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/activities/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
