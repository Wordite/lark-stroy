import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { FooterColumn, FooterLink } from '../types'

const KEY = ['footer']

export function useFooterColumns() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => api.get<FooterColumn[]>('/footer/admin/columns'),
  })
}

export function useCreateFooterColumn() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { title: string; order?: number }) =>
      api.post<FooterColumn>('/footer/admin/columns', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useUpdateFooterColumn() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; title?: string; order?: number }) =>
      api.put<FooterColumn>(`/footer/admin/columns/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeleteFooterColumn() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/footer/admin/columns/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useCreateFooterLink() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ columnId, ...body }: { columnId: string; label: string; href: string; order?: number }) =>
      api.post<FooterLink>(`/footer/admin/columns/${columnId}/links`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useUpdateFooterLink() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; label?: string; href?: string; order?: number }) =>
      api.put<FooterLink>(`/footer/admin/links/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeleteFooterLink() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/footer/admin/links/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
