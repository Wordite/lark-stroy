import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/shared/api/client'
import type { Lead, LeadStatus, Paginated } from '../types'

const KEY = ['leads']

export interface LeadNote {
  id: string
  leadId: string
  authorId: string | null
  authorName: string
  body: string
  createdAt: string
}

export interface BlacklistEntry {
  id: string
  phone: string
  reason: string | null
  createdById: string | null
  createdAt: string
  leadsCount: number
}

export interface LeadWithMeta extends Lead {
  hidden?: boolean
  _count?: { notes: number }
}

export interface LeadHistory {
  phone: string
  items: (LeadWithMeta & { notes: LeadNote[] })[]
  blacklisted: { id: string; phone: string; reason: string | null } | null
}

export function useLeads(params: {
  status?: LeadStatus
  page?: number
  limit?: number
  blacklisted?: 'true' | 'false' | 'all'
} = {}) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => v !== undefined && qs.append(k, String(v)))
  return useQuery({
    queryKey: [...KEY, params],
    queryFn: () => api.get<Paginated<LeadWithMeta>>(`/leads?${qs.toString()}`),
  })
}

export function useUpdateLead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; status?: LeadStatus; assignedToId?: string | null; note?: string }) =>
      api.put<Lead>(`/leads/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeleteLead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/leads/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

// ── Notes ──────────────────────────────────────────────────────────
export function useLeadNotes(leadId: string | null) {
  return useQuery({
    queryKey: [...KEY, leadId, 'notes'],
    queryFn: () => api.get<LeadNote[]>(`/leads/${leadId}/notes`),
    enabled: !!leadId,
  })
}

export function useAddLeadNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ leadId, body }: { leadId: string; body: string }) =>
      api.post<LeadNote>(`/leads/${leadId}/notes`, { body }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: KEY })
      qc.invalidateQueries({ queryKey: [...KEY, vars.leadId, 'notes'] })
    },
  })
}

export function useDeleteLeadNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ leadId, noteId }: { leadId: string; noteId: string }) =>
      api.del(`/leads/${leadId}/notes/${noteId}`),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: KEY })
      qc.invalidateQueries({ queryKey: [...KEY, vars.leadId, 'notes'] })
    },
  })
}

// ── By phone history ────────────────────────────────────────────────
export function useLeadsByPhone(phone: string | null) {
  return useQuery({
    queryKey: [...KEY, 'by-phone', phone],
    queryFn: () => api.get<LeadHistory>(`/leads/by-phone/${encodeURIComponent(phone!)}`),
    enabled: !!phone,
  })
}

// ── Blacklist ──────────────────────────────────────────────────────
export function useBlacklist() {
  return useQuery({
    queryKey: [...KEY, 'blacklist'],
    queryFn: () => api.get<BlacklistEntry[]>('/leads/blacklist'),
  })
}

export function useAddBlacklist() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { phone: string; reason?: string }) =>
      api.post<BlacklistEntry>('/leads/blacklist', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY })
    },
  })
}

export function useRemoveBlacklist() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/leads/blacklist/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY })
    },
  })
}

// ── Notification settings (admin only) ─────────────────────────────
export interface LeadNotificationSettings {
  enabled: boolean
  mode: 'all-admins' | 'roles' | 'users'
  roleIds: string[]
  userIds: string[]
}

export interface NotificationCandidate {
  id: string
  name: string
  email: string
  roleData: { id: string; name: string; level: number } | null
}
export interface NotificationRoleCandidate {
  id: string
  name: string
  level: number
  _count: { users: number }
}

export function useNotificationSettings(enabled: boolean) {
  return useQuery({
    queryKey: [...KEY, 'notification-settings'],
    queryFn: () => api.get<LeadNotificationSettings>('/leads/notification-settings'),
    enabled,
  })
}

export function useUpdateNotificationSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (s: LeadNotificationSettings) =>
      api.put<LeadNotificationSettings>('/leads/notification-settings', s),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, 'notification-settings'] }),
  })
}

export function useNotificationCandidates(enabled: boolean) {
  return useQuery({
    queryKey: [...KEY, 'notification-candidates'],
    queryFn: () =>
      api.get<{
        users: NotificationCandidate[]
        roles: NotificationRoleCandidate[]
      }>('/leads/users-for-notifications'),
    enabled,
  })
}
