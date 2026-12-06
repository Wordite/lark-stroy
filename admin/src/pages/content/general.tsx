import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  useSiteSettings, useUpsertSiteSettings,
} from '@/entities/contacts/api'
import { mediaUrl } from '@/shared/api/mediaUrl'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Plus, Trash2, Save, ImageIcon, Building2, Phone, Mail, MapPin, Clock,
  Copyright, Pencil, Sparkles, Ruler,
  type LucideIcon,
} from 'lucide-react'
import { MediaUploader } from '@/components/MediaUploader'
import { SOCIAL_PRESETS } from '@/components/socialPresets'

interface FieldDef {
  key: string
  label: string
  placeholder?: string
  multiline?: boolean
  Icon: LucideIcon
  iconSvg?: string
}

const TG_PRESET = SOCIAL_PRESETS.find((p) => p.id === 'telegram')!
const VK_PRESET = SOCIAL_PRESETS.find((p) => p.id === 'vk')!
const WA_PRESET = SOCIAL_PRESETS.find((p) => p.id === 'whatsapp')!

const BRAND_FIELDS: FieldDef[] = [
  { key: 'site_title', label: 'Название сайта', placeholder: 'Ларк Строй', Icon: Building2 },
  { key: 'site_tagline', label: 'Слоган / краткое описание', placeholder: 'Строительная компания полного цикла', multiline: true, Icon: Pencil },
]

const CONTACT_FIELDS: FieldDef[] = [
  { key: 'contact_phone', label: 'Телефон', placeholder: '+7 (XXX) XXX-XX-XX', Icon: Phone },
  { key: 'contact_email', label: 'Email', placeholder: 'hello@example.com', Icon: Mail },
  { key: 'contact_address', label: 'Адрес', placeholder: 'г. Симферополь, ул. ...', multiline: true, Icon: MapPin },
  { key: 'contact_working_hours', label: 'Часы работы', placeholder: 'Пн–Пт 9:00–18:00', Icon: Clock },
]

const SOCIAL_FIELDS: FieldDef[] = [
  { key: 'contact_telegram', label: 'Telegram', placeholder: 'https://t.me/username', Icon: Phone, iconSvg: TG_PRESET.iconSvg },
  { key: 'contact_vk', label: 'ВКонтакте', placeholder: 'https://vk.com/group', Icon: Phone, iconSvg: VK_PRESET.iconSvg },
  { key: 'contact_whatsapp', label: 'WhatsApp', placeholder: 'https://wa.me/79991234567', Icon: Phone, iconSvg: WA_PRESET.iconSvg },
]

const FOOTER_FIELDS: FieldDef[] = [
  { key: 'footer_copyright', label: 'Копирайт в футере', placeholder: '© 2024 Ларк Строй', Icon: Copyright },
]

export function GeneralContentPage() {
  const { data: settings = [] } = useSiteSettings()
  const upsert = useUpsertSiteSettings()

  const [values, setValues] = useState<Record<string, string>>({})
  const [buckets, setBuckets] = useState<AreaBucket[]>([])

  useEffect(() => {
    const map: Record<string, string> = {}
    for (const s of settings) map[s.key] = s.value
    setValues(map)
    setBuckets(parseBuckets(map.project_area_buckets))
  }, [settings])

  const saveAll = async () => {
    try {
      const next = { ...values, project_area_buckets: JSON.stringify(buckets) }
      await upsert.mutateAsync(next)
      toast.success('Настройки сохранены')
    } catch (e) { toast.error((e as Error).message) }
  }

  const addBucket = () => setBuckets([...buckets, { min: 0, max: null, label: '' }])
  const updateBucket = (i: number, patch: Partial<AreaBucket>) =>
    setBuckets(buckets.map((b, idx) => (idx === i ? { ...b, ...patch } : b)))
  const removeBucket = (i: number) => setBuckets(buckets.filter((_, idx) => idx !== i))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Общие настройки</h1>
          <p className="text-muted-foreground mt-1">Бренд, контакты и социальные сети, отображаемые на сайте.</p>
        </div>
        <Button onClick={saveAll} disabled={upsert.isPending} size="lg">
          <Save className="h-4 w-4 mr-2" />
          {upsert.isPending ? 'Сохранение...' : 'Сохранить всё'}
        </Button>
      </div>

      {/* Branding */}
      <Section
        Icon={ImageIcon}
        title="Брендинг сайта"
        description="Логотип, фавикон, название и слоган, отображаемые в шапке и футере."
        accent="text-violet-500 bg-violet-500/10"
        ring="ring-violet-500/20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="space-y-3">
            <Label className="flex items-center gap-1.5"><ImageIcon className="h-3.5 w-3.5" /> Логотип</Label>
            <LogoBlock
              url={values.site_logo_url}
              onChange={(url) => setValues({ ...values, site_logo_url: url })}
              hint="PNG / SVG / WebP, отображается в шапке и футере"
              previewClassName="max-h-24"
            />
          </div>

          <div className="space-y-3">
            <Label className="flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5" /> Favicon</Label>
            <LogoBlock
              url={values.site_favicon_url}
              onChange={(url) => setValues({ ...values, site_favicon_url: url })}
              hint="Иконка во вкладке браузера. Лучше 32×32 PNG / ICO / SVG"
              previewClassName="max-h-12"
              compact
            />
          </div>

          <div className="space-y-4">
            {BRAND_FIELDS.map((f) => (
              <FieldRow key={f.key} field={f} values={values} setValues={setValues} />
            ))}
          </div>
        </div>
      </Section>

      {/* Contacts */}
      <Section
        Icon={Phone}
        title="Контактная информация"
        description="Телефон, email, адрес, часы работы и социальные сети — отображаются в шапке, футере и на странице контактов."
        accent="text-emerald-500 bg-emerald-500/10"
        ring="ring-emerald-500/20"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CONTACT_FIELDS.map((f) => (
            <FieldRow key={f.key} field={f} values={values} setValues={setValues} />
          ))}
        </div>

        <div className="mt-5 pt-5 border-t">
          <Label className="text-xs text-muted-foreground mb-3 block uppercase tracking-wide">Соц. сети и мессенджеры</Label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SOCIAL_FIELDS.map((f) => (
              <FieldRow key={f.key} field={f} values={values} setValues={setValues} />
            ))}
          </div>
        </div>
      </Section>

      {/* Footer */}
      <Section
        Icon={Copyright}
        title="Футер"
        description="Тексты в нижней части сайта."
        accent="text-sky-500 bg-sky-500/10"
        ring="ring-sky-500/20"
      >
        <div className="space-y-4">
          {FOOTER_FIELDS.map((f) => (
            <FieldRow key={f.key} field={f} values={values} setValues={setValues} />
          ))}
        </div>
      </Section>

      {/* Area buckets for project filter */}
      <Section
        Icon={Ruler}
        title="Диапазоны площадей (фильтр проектов)"
        description="Список диапазонов, которые показываются в выпадающем фильтре «Площадь» на странице проектов и в админке."
        accent="text-amber-500 bg-amber-500/10"
        ring="ring-amber-500/20"
      >
        <div className="space-y-2">
          {buckets.length === 0 && (
            <p className="text-xs text-muted-foreground py-2">
              Диапазоны не заданы — будут использованы значения по умолчанию.
            </p>
          )}
          {buckets.map((b, i) => (
            <div key={i} className="flex items-end gap-2 p-2 rounded-md border bg-background">
              <div className="w-24">
                <Label className="text-xs">От, м²</Label>
                <Input
                  type="number"
                  value={b.min ?? 0}
                  onChange={(e) => updateBucket(i, { min: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="w-24">
                <Label className="text-xs">До, м²</Label>
                <Input
                  type="number"
                  value={b.max ?? ''}
                  onChange={(e) => updateBucket(i, { max: e.target.value ? Number(e.target.value) : null })}
                  placeholder="∞"
                />
              </div>
              <div className="flex-1">
                <Label className="text-xs">Подпись</Label>
                <Input
                  value={b.label}
                  onChange={(e) => updateBucket(i, { label: e.target.value })}
                  placeholder="до 1 000 м²"
                />
              </div>
              <Button variant="ghost" size="icon" onClick={() => removeBucket(i)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={addBucket}>
            <Plus className="h-3.5 w-3.5 mr-1.5" /> Добавить диапазон
          </Button>
        </div>
      </Section>
    </div>
  )
}

interface AreaBucket {
  min: number
  max: number | null
  label: string
}

function parseBuckets(json: string | undefined): AreaBucket[] {
  if (!json) return []
  try {
    const arr = JSON.parse(json)
    if (!Array.isArray(arr)) return []
    return arr
      .map((b: any) => ({
        min: Number(b.min) || 0,
        max: b.max == null || b.max === '' ? null : Number(b.max),
        label: String(b.label ?? ''),
      }))
      .filter((b) => b.label.trim())
  } catch {
    return []
  }
}

function Section({
  Icon, title, description, accent, ring, children,
}: {
  Icon: LucideIcon
  title: string
  description: string
  accent: string
  ring: string
  children: React.ReactNode
}) {
  return (
    <div className={`rounded-xl border bg-card overflow-hidden ring-1 ${ring}`}>
      <div className="px-5 py-4 flex items-center gap-3 border-b bg-muted/30">
        <div className={`h-11 w-11 rounded-lg flex items-center justify-center ${accent}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold leading-tight">{title}</h2>
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        </div>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

function LogoBlock({
  url, onChange, hint, previewClassName, compact,
}: {
  url?: string
  onChange: (url: string) => void
  hint: string
  previewClassName: string
  compact?: boolean
}) {
  const minH = compact ? 'min-h-[7rem]' : 'min-h-[10rem]'
  return (
    <div className={`rounded-lg border-2 border-dashed bg-muted/30 p-4 flex flex-col items-center justify-center ${minH} gap-3`}>
      {url ? (
        <>
          <img src={mediaUrl(url)} alt="" className={`${previewClassName} max-w-full object-contain`} />
          <div className="flex items-center gap-2">
            <MediaUploader
              multiple={false}
              label="Заменить"
              onUploaded={(media) => media[0] && onChange(media[0].url)}
            />
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={() => onChange('')}
              title="Удалить"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </>
      ) : (
        <>
          <ImageIcon className="h-8 w-8 text-muted-foreground/40" />
          <p className="text-xs text-muted-foreground text-center px-2">{hint}</p>
          <MediaUploader
            multiple={false}
            label="Загрузить"
            onUploaded={(media) => media[0] && onChange(media[0].url)}
          />
        </>
      )}
    </div>
  )
}

function FieldRow({
  field, values, setValues,
}: {
  field: FieldDef
  values: Record<string, string>
  setValues: (v: Record<string, string>) => void
}) {
  const Icon = field.Icon
  return (
    <div>
      <Label className="flex items-center gap-1.5 mb-1.5">
        {field.iconSvg ? (
          <span
            className="h-3.5 w-3.5 inline-flex items-center [&_svg]:max-h-3.5 [&_svg]:max-w-3.5"
            dangerouslySetInnerHTML={{ __html: field.iconSvg }}
          />
        ) : (
          <Icon className="h-3.5 w-3.5" />
        )}
        {field.label}
      </Label>
      {field.multiline ? (
        <Textarea
          value={values[field.key] ?? ''}
          onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
          rows={2}
          placeholder={field.placeholder}
        />
      ) : (
        <Input
          value={values[field.key] ?? ''}
          onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
          placeholder={field.placeholder}
        />
      )}
    </div>
  )
}
