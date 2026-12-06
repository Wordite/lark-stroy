import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { News, Paginated } from '../types'

const KEY = ['news']

export interface NewsInput {
  title: string
  slug?: string
  excerpt?: string
  content: string
  imageId?: string | null
  published?: boolean
}

export function useNewsList(page = 1, limit = 20) {
  return useQuery({
    queryKey: [...KEY, page, limit],
    queryFn: () => api.get<Paginated<News>>(`/news/admin?page=${page}&limit=${limit}`),
  })
}

export function useCreateNews() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: NewsInput) => api.post<News>('/news', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useUpdateNews() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: NewsInput & { id: string }) =>
      api.put<News>(`/news/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeleteNews() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/news/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
