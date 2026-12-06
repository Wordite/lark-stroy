import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { HomeBlockAdmin, HomeBlockMode } from '../types'

const KEY = ['home-content']

export function useHomeBlocks() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => api.get<HomeBlockAdmin[]>('/home-content/admin'),
  })
}

export function useHomeBlock(key: string) {
  return useQuery({
    queryKey: [...KEY, key],
    queryFn: () => api.get<HomeBlockAdmin>(`/home-content/admin/${key}`),
    enabled: !!key,
  })
}

export interface HomeBlockUpdate {
  title?: string
  subtitle?: string
  mode?: HomeBlockMode
  activityId?: string | null
  limit?: number
  newsId?: string | null
  config?: Record<string, unknown>
  manualProjects?: { projectId: string; order?: number }[]
}

export function useUpdateHomeBlock() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ key, ...body }: HomeBlockUpdate & { key: string }) =>
      api.put<HomeBlockAdmin>(`/home-content/admin/${key}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
