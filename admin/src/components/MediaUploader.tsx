import { useRef, useState } from 'react'
import imageCompression from 'browser-image-compression'
import { Button } from '@/components/ui/button'
import { ImagePlus, Loader2 } from 'lucide-react'
import { API_URL } from '@/shared/api/client'
import type { Media } from '@/entities/types'

interface Props {
  onUploaded: (media: Media[]) => void
  multiple?: boolean
  disabled?: boolean
  label?: string
}

export function MediaUploader({ onUploaded, multiple = true, disabled, label }: Props) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const handle = async (files: FileList | null) => {
    if (!files || disabled) return
    setBusy(true)
    try {
      const uploaded: Media[] = []
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue
        let toSend: File = file
        if (file.type !== 'image/svg+xml') {
          const compressed = await imageCompression(file, {
            maxSizeMB: 1.5,
            maxWidthOrHeight: 1920,
            useWebWorker: true,
            fileType: 'image/webp',
          })
          toSend = new File(
            [compressed],
            file.name.replace(/\.[^/.]+$/, '') + '.webp',
            { type: 'image/webp' },
          )
        }
        const fd = new FormData()
        fd.append('file', toSend)
        const res = await fetch(`${API_URL}/media/upload`, {
          method: 'POST',
          credentials: 'include',
          body: fd,
        })
        if (!res.ok) throw new Error('Не удалось загрузить файл')
        const media = (await res.json()) as Media
        uploaded.push(media)
      }
      onUploaded(uploaded)
    } catch (e) {
      console.error(e)
      alert((e as Error).message)
    } finally {
      setBusy(false)
      if (ref.current) ref.current.value = ''
    }
  }

  return (
    <>
      <Button type="button" variant="outline" disabled={disabled || busy} onClick={() => ref.current?.click()}>
        {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ImagePlus className="h-4 w-4 mr-2" />}
        {busy ? 'Загрузка...' : label ?? 'Загрузить изображения'}
      </Button>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        multiple={multiple}
        className="hidden"
        onChange={(e) => handle(e.target.files)}
        disabled={disabled || busy}
      />
    </>
  )
}
