import { useState } from 'react'
import LiteYouTubeEmbed from 'react-lite-youtube-embed'
import 'react-lite-youtube-embed/dist/LiteYouTubeEmbed.css'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  getMediaType,
  extractYouTubeId,
  extractGoogleDriveId,
  extractYandexDiskKey,
  extractUrls,
  getGoogleDriveEmbedUrl,
  getYandexDiskEmbedUrl,
} from '@/lib/media-utils'
import { ExternalLink, Play, Image as ImageIcon } from 'lucide-react'

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000'

function getFullImageUrl(url: string): string {
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url
  }
  return `${BASE_URL}${url}`
}

interface MediaRendererProps {
  images?: string[]
  text?: string
  className?: string
}

interface VideoModalProps {
  isOpen: boolean
  onClose: () => void
  type: 'youtube' | 'google-drive' | 'yandex-disk'
  id: string
  title?: string
}

function VideoModal({ isOpen, onClose, type, id, title }: VideoModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{title || 'Video'}</DialogTitle>
        </DialogHeader>
        <div className="aspect-video w-full">
          {type === 'youtube' && (
            <LiteYouTubeEmbed
              id={id}
              title={title || 'YouTube Video'}
              poster="maxresdefault"
              wrapperClass="yt-lite rounded-lg overflow-hidden"
            />
          )}
          {type === 'google-drive' && (
            <iframe
              src={getGoogleDriveEmbedUrl(id)}
              className="w-full h-full rounded-lg"
              allow="autoplay"
              allowFullScreen
            />
          )}
          {type === 'yandex-disk' && (
            <iframe
              src={getYandexDiskEmbedUrl(id)}
              className="w-full h-full rounded-lg"
              allow="autoplay"
              allowFullScreen
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface ImageModalProps {
  isOpen: boolean
  onClose: () => void
  src: string
}

function ImageModal({ isOpen, onClose, src }: ImageModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl p-2">
        <img
          src={src}
          alt="Full size"
          className="w-full h-auto max-h-[85vh] object-contain rounded-lg"
        />
      </DialogContent>
    </Dialog>
  )
}

interface VideoInfo {
  type: 'youtube' | 'google-drive' | 'yandex-disk'
  id: string
  url: string
}

export function MediaRenderer({ images = [], text = '', className = '' }: MediaRendererProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [selectedVideo, setSelectedVideo] = useState<VideoInfo | null>(null)

  // Extract video URLs from text
  const urls = extractUrls(text)
  const videos: VideoInfo[] = []

  for (const url of urls) {
    const mediaType = getMediaType(url)

    if (mediaType === 'youtube') {
      const id = extractYouTubeId(url)
      if (id) videos.push({ type: 'youtube', id, url })
    } else if (mediaType === 'google-drive') {
      const id = extractGoogleDriveId(url)
      if (id) videos.push({ type: 'google-drive', id, url })
    } else if (mediaType === 'yandex-disk') {
      const key = extractYandexDiskKey(url)
      if (key) videos.push({ type: 'yandex-disk', id: key, url })
    }
  }

  const hasMedia = images.length > 0 || videos.length > 0

  if (!hasMedia) return null

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Images */}
      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((src, index) => {
            const fullUrl = getFullImageUrl(src)
            return (
              <button
                key={`${src}-${index}`}
                onClick={() => setSelectedImage(fullUrl)}
                className="relative group w-20 h-20 rounded-lg overflow-hidden border border-border hover:border-primary transition-colors cursor-pointer"
              >
                <img
                  src={fullUrl}
                  alt={`Image ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <ImageIcon className="w-5 h-5 text-white" />
                </div>
              </button>
            )
          })}
        </div>
      )}

      {/* Videos */}
      {videos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {videos.map((video, index) => (
            <button
              key={`${video.url}-${index}`}
              onClick={() => setSelectedVideo(video)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border hover:border-primary hover:bg-accent transition-colors text-sm cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>
                {video.type === 'youtube' && 'YouTube'}
                {video.type === 'google-drive' && 'Google Drive'}
                {video.type === 'yandex-disk' && 'Яндекс Диск'}
              </span>
              <ExternalLink className="w-3 h-3 text-muted-foreground" />
            </button>
          ))}
        </div>
      )}

      {/* Image Modal */}
      {selectedImage && (
        <ImageModal
          isOpen={!!selectedImage}
          onClose={() => setSelectedImage(null)}
          src={selectedImage}
        />
      )}

      {/* Video Modal */}
      {selectedVideo && (
        <VideoModal
          isOpen={!!selectedVideo}
          onClose={() => setSelectedVideo(null)}
          type={selectedVideo.type}
          id={selectedVideo.id}
          title={
            selectedVideo.type === 'youtube'
              ? 'YouTube Video'
              : selectedVideo.type === 'google-drive'
                ? 'Google Drive Video'
                : 'Яндекс Диск Video'
          }
        />
      )}
    </div>
  )
}
