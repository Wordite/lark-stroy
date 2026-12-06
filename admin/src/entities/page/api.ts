import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'

export interface Page {
  id: string
  slug: string
  title: string
  content: string
  published: boolean
  order: number
  createdAt: string
  updatedAt: string
}

export interface PageInput {
  title: string
  slug?: string
  content: string
  published?: boolean
  order?: number
}

const KEY = ['pages']

export function usePages() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => api.get<Page[]>('/pages/admin'),
  })
}

export function useCreatePage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: PageInput) => api.post<Page>('/pages', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useUpdatePage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: PageInput & { id: string }) =>
      api.put<Page>(`/pages/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeletePage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/pages/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
