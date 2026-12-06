import { useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { toast } from 'sonner'
import {
  Eye,
  Pencil,
  Columns2,
  Bold,
  Italic,
  Heading1,
  Heading2,
  Heading3,
  Quote,
  List,
  ListOrdered,
  Link as LinkIcon,
  Code,
  ImagePlus,
  Strikethrough,
  Loader2,
} from 'lucide-react'
import imageCompression from 'browser-image-compression'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { API_URL } from '@/shared/api/client'
import { mediaUrl } from '@/shared/api/mediaUrl'

type Mode = 'edit' | 'preview' | 'split'

interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
  rows?: number
  placeholder?: string
  className?: string
}

export function MarkdownEditor({
  value,
  onChange,
  rows = 10,
  placeholder = 'Поддерживается Markdown: # заголовки, **жирный**, *курсив*, ~~зачёркнутый~~, - списки, [ссылки](url), ![изображения](url)',
  className = '',
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<Mode>('edit')
  const [uploading, setUploading] = useState(false)
  const taRef = useRef<HTMLTextAreaElement | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)

  const apply = (
    transform: (sel: string) => { text: string; selectionStart?: number; selectionEnd?: number },
  ) => {
    const ta = taRef.current
    if (!ta) return
    const start = ta.selectionStart
    const end = ta.selectionEnd
    const before = value.slice(0, start)
    const selected = value.slice(start, end)
    const after = value.slice(end)
    const result = transform(selected)
    const next = before + result.text + after
    onChange(next)
    requestAnimationFrame(() => {
      ta.focus()
      const ns = result.selectionStart ?? before.length + result.text.length
      const ne = result.selectionEnd ?? ns
      ta.setSelectionRange(ns, ne)
    })
  }

  const wrap = (left: string, right: string = left, placeholder = '') =>
    apply((sel) => {
      const text = sel || placeholder
      return { text: `${left}${text}${right}` }
    })

  const linePrefix = (prefix: string) =>
    apply((sel) => {
      const text = (sel || 'Текст').split('\n').map((l) => `${prefix}${l}`).join('\n')
      return { text }
    })

  const insertLink = () =>
    apply((sel) => {
      const text = sel || 'текст ссылки'
      return { text: `[${text}](https://)` }
    })

  const insertText = (text: string) =>
    apply(() => ({ text }))

  const handleImageUpload = async (file: File) => {
    setUploading(true)
    try {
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
      if (!res.ok) throw new Error('Не удалось загрузить изображение')
      const media = await res.json()
      const url = mediaUrl(media.url) ?? media.url
      const alt = file.name.replace(/\.[^/.]+$/, '')
      insertText(`\n![${alt}](${url})\n`)
      toast.success('Изображение вставлено')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const tools = [
    { icon: Bold, title: 'Жирный (**текст**)', onClick: () => wrap('**', '**', 'жирный') },
    { icon: Italic, title: 'Курсив (*текст*)', onClick: () => wrap('*', '*', 'курсив') },
    { icon: Strikethrough, title: 'Зачёркнутый (~~текст~~)', onClick: () => wrap('~~', '~~', 'зачёркнутый') },
    { icon: Heading1, title: 'Заголовок 1', onClick: () => linePrefix('# ') },
    { icon: Heading2, title: 'Заголовок 2', onClick: () => linePrefix('## ') },
    { icon: Heading3, title: 'Заголовок 3', onClick: () => linePrefix('### ') },
    { icon: List, title: 'Маркированный список', onClick: () => linePrefix('- ') },
    { icon: ListOrdered, title: 'Нумерованный список', onClick: () => linePrefix('1. ') },
    { icon: Quote, title: 'Цитата', onClick: () => linePrefix('> ') },
    { icon: LinkIcon, title: 'Ссылка', onClick: insertLink },
    { icon: Code, title: 'Код (`текст`)', onClick: () => wrap('`', '`', 'код') },
    {
      icon: uploading ? Loader2 : ImagePlus,
      title: 'Вставить изображение',
      onClick: () => fileRef.current?.click(),
      iconClass: uploading ? 'animate-spin' : '',
    },
  ]

  return (
    <div className={`rounded-md border bg-background overflow-hidden ${className}`}>
      <div className="flex items-center justify-between border-b bg-muted/30 px-2 py-1.5 gap-2 flex-wrap">
        <div className="flex items-center gap-0.5">
          {tools.map((t, i) => (
            <Button
              key={i}
              type="button"
              variant="ghost"
              size="icon"
              className={cn('h-7 w-7', mode === 'preview' && 'opacity-40 pointer-events-none')}
              title={t.title}
              onClick={t.onClick}
              disabled={uploading}
            >
              <t.icon className={cn('h-3.5 w-3.5', (t as any).iconClass)} />
            </Button>
          ))}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleImageUpload(f)
            }}
          />
        </div>
        <div className="flex gap-1 ml-auto">
          <Button
            type="button"
            variant={mode === 'edit' ? 'secondary' : 'ghost'}
            size="sm"
            className="h-7 px-2"
            onClick={() => setMode('edit')}
          >
            <Pencil className="h-3.5 w-3.5 mr-1" /> Редактор
          </Button>
          <Button
            type="button"
            variant={mode === 'split' ? 'secondary' : 'ghost'}
            size="sm"
            className="h-7 px-2"
            onClick={() => setMode('split')}
          >
            <Columns2 className="h-3.5 w-3.5 mr-1" /> Сплит
          </Button>
          <Button
            type="button"
            variant={mode === 'preview' ? 'secondary' : 'ghost'}
            size="sm"
            className="h-7 px-2"
            onClick={() => setMode('preview')}
          >
            <Eye className="h-3.5 w-3.5 mr-1" /> Превью
          </Button>
        </div>
      </div>

      <div className={mode === 'split' ? 'grid grid-cols-2 divide-x' : ''}>
        {(mode === 'edit' || mode === 'split') && (
          <textarea
            ref={taRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            rows={rows}
            placeholder={placeholder}
            className="bg-transparent w-full min-w-0 px-3 py-2 outline-none resize-y font-mono text-sm leading-relaxed placeholder:text-muted-foreground focus-visible:ring-0"
          />
        )}
        {(mode === 'preview' || mode === 'split') && (
          <div
            className="max-w-none p-3 text-sm leading-relaxed [&_h1]:text-xl [&_h1]:font-bold [&_h1]:mt-3 [&_h1]:mb-1.5 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h3]:text-base [&_h3]:font-medium [&_h3]:mt-2 [&_h3]:mb-1.5 [&_p]:my-1.5 [&_a]:text-primary [&_a]:underline [&_strong]:font-semibold [&_em]:italic [&_del]:line-through [&_del]:opacity-70 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-1.5 [&_li]:my-0.5 [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:bg-muted [&_code]:text-xs [&_pre]:bg-muted [&_pre]:p-2 [&_pre]:rounded [&_pre]:my-2 [&_pre_code]:!bg-transparent [&_pre_code]:!p-0 [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_blockquote]:my-2 [&_blockquote]:text-muted-foreground [&_img]:max-w-full [&_img]:h-auto [&_img]:my-2 [&_img]:rounded [&_table]:border-collapse [&_table]:w-full [&_table]:my-2 [&_th]:border [&_th]:px-2 [&_th]:py-1 [&_th]:bg-muted [&_th]:text-left [&_td]:border [&_td]:px-2 [&_td]:py-1 [&_hr]:my-3 [&_hr]:border-t"
            style={{ minHeight: `${rows * 1.5}rem` }}
          >
            {value.trim() ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown>
            ) : (
              <p className="text-muted-foreground text-sm">Нет содержимого</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
