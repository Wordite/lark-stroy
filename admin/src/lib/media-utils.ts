export type MediaType = 'image' | 'youtube' | 'google-drive' | 'yandex-disk' | 'unknown'

/**
 * Determine media type from URL
 */
export function getMediaType(url: string): MediaType {
  if (!url) return 'unknown'

  // Check for image extensions
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp']
  const lowercaseUrl = url.toLowerCase()
  if (imageExtensions.some(ext => lowercaseUrl.includes(ext))) {
    return 'image'
  }

  // Check for YouTube
  if (
    url.includes('youtube.com/watch') ||
    url.includes('youtu.be/') ||
    url.includes('youtube.com/embed/')
  ) {
    return 'youtube'
  }

  // Check for Google Drive
  if (url.includes('drive.google.com')) {
    return 'google-drive'
  }

  // Check for Yandex Disk
  if (url.includes('disk.yandex.ru') || url.includes('yadi.sk')) {
    return 'yandex-disk'
  }

  return 'unknown'
}

/**
 * Extract YouTube video ID from URL
 */
export function extractYouTubeId(url: string): string | null {
  if (!url) return null

  // youtube.com/watch?v=VIDEO_ID
  const watchMatch = url.match(/youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/)
  if (watchMatch) return watchMatch[1]

  // youtu.be/VIDEO_ID
  const shortMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/)
  if (shortMatch) return shortMatch[1]

  // youtube.com/embed/VIDEO_ID
  const embedMatch = url.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/)
  if (embedMatch) return embedMatch[1]

  return null
}

/**
 * Extract Google Drive file ID from URL
 */
export function extractGoogleDriveId(url: string): string | null {
  if (!url) return null

  // drive.google.com/file/d/FILE_ID/view
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)
  if (fileMatch) return fileMatch[1]

  // drive.google.com/open?id=FILE_ID
  const openMatch = url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/)
  if (openMatch) return openMatch[1]

  return null
}

/**
 * Extract Yandex Disk public key from URL
 */
export function extractYandexDiskKey(url: string): string | null {
  if (!url) return null

  // disk.yandex.ru/i/KEY or yadi.sk/i/KEY
  const match = url.match(/(?:disk\.yandex\.ru|yadi\.sk)\/i\/([a-zA-Z0-9_-]+)/)
  if (match) return match[1]

  // disk.yandex.ru/d/KEY
  const dMatch = url.match(/disk\.yandex\.ru\/d\/([a-zA-Z0-9_-]+)/)
  if (dMatch) return dMatch[1]

  return null
}

/**
 * Extract all URLs from text
 */
export function extractUrls(text: string): string[] {
  if (!text) return []
  const urlRegex = /(https?:\/\/[^\s<>"{}|\\^`[\]]+)/gi
  return text.match(urlRegex) || []
}

/**
 * Get embed URL for Google Drive
 */
export function getGoogleDriveEmbedUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/preview`
}

/**
 * Get embed URL for Yandex Disk
 */
export function getYandexDiskEmbedUrl(key: string): string {
  return `https://disk.yandex.ru/i/${key}`
}
