import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { Service } from '../types'

export interface ServiceInput {
  activityId: string
  title: string
  slug?: string
  description: string
  imageId?: string | null
  order?: number
  published?: boolean
}

export function useCreateService() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: ServiceInput) => api.post<Service>('/services', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['activities'] }),
  })
}

export function useUpdateService() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<ServiceInput> & { id: string }) =>
      api.put<Service>(`/services/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['activities'] }),
  })
}

export function useDeleteService() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/services/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['activities'] }),
  })
}
