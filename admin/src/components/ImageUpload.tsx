import { useState, useRef, useCallback, useEffect } from 'react'
import imageCompression from 'browser-image-compression'
import { Button } from '@/components/ui/button'
import { X, ImagePlus, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ImageUploadProps {
  images: File[]
  onChange: (images: File[]) => void
  maxImages?: number
  maxSizeMB?: number
  disabled?: boolean
  className?: string
  variant?: 'default' | 'inline'
}

export function ImageUpload({
  images,
  onChange,
  maxImages = 5,
  maxSizeMB = 1.5,
  disabled = false,
  className,
  variant = 'default',
}: ImageUploadProps) {
  const [isCompressing, setIsCompressing] = useState(false)
  const [previews, setPreviews] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  // Sync previews with images prop - clear previews when images are cleared externally
  useEffect(() => {
    if (images.length === 0 && previews.length > 0) {
      // Revoke all object URLs to prevent memory leaks
      previews.forEach(url => URL.revokeObjectURL(url))
      setPreviews([])
    }
  }, [images.length, previews])

  const compressImage = async (file: File): Promise<File> => {
    const options = {
      maxSizeMB,
      maxWidthOrHeight: 1920,
      useWebWorker: true,
      fileType: 'image/webp',
    }
    try {
      const compressed = await imageCompression(file, options)
      // Ensure file has proper extension based on type
      const ext = compressed.type === 'image/webp' ? '.webp' :
                  compressed.type === 'image/png' ? '.png' :
                  compressed.type === 'image/gif' ? '.gif' : '.jpg'
      const baseName = file.name.replace(/\.[^/.]+$/, '') || 'image'
      return new File([compressed], `${baseName}${ext}`, { type: compressed.type })
    } catch (err) {
      console.error('Image compression failed:', err)
      return file
    }
  }

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files || disabled) return

    const newFiles: File[] = []
    const newPreviews: string[] = []

    setIsCompressing(true)

    for (let i = 0; i < files.length; i++) {
      if (images.length + newFiles.length >= maxImages) break

      const file = files[i]
      if (!file.type.startsWith('image/')) continue

      const compressedFile = await compressImage(file)
      newFiles.push(compressedFile)

      const preview = URL.createObjectURL(compressedFile)
      newPreviews.push(preview)
    }

    setIsCompressing(false)

    const updatedImages = [...images, ...newFiles]
    const updatedPreviews = [...previews, ...newPreviews]

    onChange(updatedImages)
    setPreviews(updatedPreviews)
  }, [images, previews, maxImages, onChange, disabled, maxSizeMB])

  const handleRemove = (index: number) => {
    if (disabled) return

    URL.revokeObjectURL(previews[index])

    const newImages = images.filter((_, i) => i !== index)
    const newPreviews = previews.filter((_, i) => i !== index)

    onChange(newImages)
    setPreviews(newPreviews)
  }

  const canAddMore = images.length < maxImages

  // Inline variant: button and previews on same row
  if (variant === 'inline') {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        {canAddMore && (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => !disabled && !isCompressing && inputRef.current?.click()}
              disabled={disabled || isCompressing}
            >
              {isCompressing ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4 mr-2" />
              )}
              {isCompressing ? 'Сжатие...' : `Изображения${images.length > 0 ? ` (${images.length}/${maxImages})` : ''}`}
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handleFiles(e.target.files)}
              className="hidden"
              disabled={disabled || isCompressing}
            />
          </>
        )}
        {/* Inline previews as small squares */}
        {previews.map((preview, index) => (
          <div
            key={preview}
            className="relative group w-8 h-8 rounded overflow-hidden border border-border shrink-0"
          >
            <img
              src={preview}
              alt={`Preview ${index + 1}`}
              className="w-full h-full object-cover"
            />
            {!disabled && (
              <button
                type="button"
                onClick={() => handleRemove(index)}
                className="absolute -top-1 -right-1 w-4 h-4 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            )}
          </div>
        ))}
      </div>
    )
  }

  // Default variant
  return (
    <div className={cn('space-y-3', className)}>
      {/* Upload Button */}
      {canAddMore && (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => !disabled && !isCompressing && inputRef.current?.click()}
            disabled={disabled || isCompressing}
          >
            {isCompressing ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4 mr-2" />
            )}
            {isCompressing ? 'Сжатие...' : 'Добавить изображения'}
          </Button>
          <span className="text-xs text-muted-foreground">
            {images.length} / {maxImages}
          </span>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => handleFiles(e.target.files)}
            className="hidden"
            disabled={disabled || isCompressing}
          />
        </div>
      )}

      {/* Preview Grid */}
      {previews.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {previews.map((preview, index) => (
            <div
              key={preview}
              className="relative group w-16 h-16 rounded-lg overflow-hidden border border-border"
            >
              <img
                src={preview}
                alt={`Preview ${index + 1}`}
                className="w-full h-full object-cover"
              />
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  className="absolute top-0.5 right-0.5 w-5 h-5 flex items-center justify-center rounded-full bg-destructive text-destructive-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
