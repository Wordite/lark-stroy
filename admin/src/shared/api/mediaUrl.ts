const BACKEND = import.meta.env.VITE_BACKEND_URL ?? ''

export function mediaUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `${BACKEND}${url}`
}
