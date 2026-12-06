import { useRef } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Upload, X } from 'lucide-react'

interface SvgIconUploadProps {
  value: string | null | undefined
  onChange: (svg: string | null) => void
  size?: number
  className?: string
}

function normalizeSvg(svg: string): string {
  // Replace any explicit fill="..." (except "none") with currentColor so CSS color works.
  return svg.replace(/fill="(?!none\b)[^"]*"/gi, 'fill="currentColor"')
}

export function SvgIconUpload({ value, onChange, size = 64, className }: SvgIconUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const onPick = () => inputRef.current?.click()

  const onFile = async (file: File) => {
    if (!file.type.includes('svg') && !file.name.endsWith('.svg')) {
      toast.error('Загрузите файл .svg')
      return
    }
    if (file.size > 256 * 1024) {
      toast.error('SVG слишком большой (макс. 256КБ)')
      return
    }
    const text = await file.text()
    if (!/<svg[\s>]/i.test(text)) {
      toast.error('Файл не содержит <svg> элемента')
      return
    }
    onChange(normalizeSvg(text))
  }

  const onChangeFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) void onFile(f)
    e.target.value = ''
  }

  return (
    <div className={`flex items-center gap-3 ${className ?? ''}`}>
      <div
        className="rounded-lg border bg-muted/30 flex items-center justify-center shrink-0 overflow-hidden"
        style={{ width: size, height: size }}
      >
        {value ? (
          <div
            className="text-foreground [&>svg]:w-full [&>svg]:h-full [&>svg]:fill-current [&_path]:fill-current"
            style={{ width: size * 0.7, height: size * 0.7 }}
            dangerouslySetInnerHTML={{ __html: value }}
          />
        ) : (
          <span className="text-xs text-muted-foreground">SVG</span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".svg,image/svg+xml"
        className="hidden"
        onChange={onChangeFile}
      />
      <Button type="button" variant="outline" size="sm" onClick={onPick}>
        <Upload className="h-3.5 w-3.5 mr-1.5" />
        {value ? 'Заменить' : 'Загрузить SVG'}
      </Button>
      {value && (
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
          <X className="h-3.5 w-3.5 mr-1" />
          Убрать
        </Button>
      )}
    </div>
  )
}
