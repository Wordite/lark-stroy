import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { SocialLink } from '../types'

const SETTINGS_KEY = ['contacts', 'settings']
const SOCIALS_KEY = ['contacts', 'socials']

interface SettingRow { id: string; key: string; value: string }

export function useSiteSettings() {
  return useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: () => api.get<SettingRow[]>('/contacts/admin/settings'),
  })
}

export function useUpsertSiteSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Record<string, string>) => api.put('/contacts/admin/settings', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: SETTINGS_KEY }),
  })
}

export function useDeleteSiteSetting() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (key: string) => api.del(`/contacts/admin/settings/${encodeURIComponent(key)}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: SETTINGS_KEY }),
  })
}

export function useSocialLinks() {
  return useQuery({
    queryKey: SOCIALS_KEY,
    queryFn: () => api.get<SocialLink[]>('/contacts/admin/socials'),
  })
}

export function useCreateSocialLink() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: Partial<SocialLink>) => api.post<SocialLink>('/contacts/admin/socials', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: SOCIALS_KEY }),
  })
}

export function useUpdateSocialLink() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: Partial<SocialLink> & { id: string }) =>
      api.put<SocialLink>(`/contacts/admin/socials/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: SOCIALS_KEY }),
  })
}

export function useDeleteSocialLink() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/contacts/admin/socials/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: SOCIALS_KEY }),
  })
}
