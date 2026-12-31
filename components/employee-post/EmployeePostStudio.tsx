// components/employee-post/EmployeePostStudio.tsx
'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowLeft, Search, Loader2, Sparkles, ImageIcon, Upload, Check, Download, Copy, RefreshCw, RotateCcw, Send,
  ChevronDown, ChevronUp,
} from 'lucide-react'
import {
  BG_THEMES, BG_THEME_LIST, DECOR_LIST, FORMATS, LAYOUT_LIST, OCCASIONS, OCCASION_LIST,
  OCCASION_SCRIPT, TEMPLATE_LIST, LOGO_OPTIONS,
  DEFAULT_BG_ID, DEFAULT_DECOR, DEFAULT_LAYOUT, DEFAULT_TEMPLATE,
  applyCaptionOptions, buildCaptionContext, captionLimit, defaultLogoFor, isTemplateAvailable, templatesForOccasion,
  type DecorId, type FormatId, type LayoutId, type LogoId, type OccasionId, type TemplateId,
} from '@/lib/employee-post/config'
import {
  FONT_LIST, KIND_LABEL, TEXT_KEYS, TEXT_KEY_LABEL, textKeysFor,
  type FontKind, type TextKey, type TextStyles,
} from '@/lib/employee-post/fonts'
import { saveEmployeePost } from '@/lib/employee-post/handoff'
import { useImagePreview } from './useImagePreview'
import { fileToSquareJpegDataUri, pngToJpegBlob } from './image-utils'
import { ScheduledAutoPosts } from './ScheduledAutoPosts'

interface EmployeeItem {
  id: string
  name: string
  designation: string | null
  joiningDate: string | null
  photoUrl: string | null
}

const TONES = ['professional', 'casual', 'funny', 'inspirational']
const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const STEP_COUNT = 6

const inputCls =
  'w-full text-sm px-3 py-2 border border-border rounded-lg bg-background outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/10'

// Aane wali (ya aaj ki) work anniversary ka number
function yearsBadge(iso: string | null | undefined) {
  if (!iso) return ''
  const joined = new Date(iso)
  const month = joined.getUTCMonth()
  const day = joined.getUTCDate()

  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  // Is saal ki anniversary nikal chuki hai to agle saal wali
  let year = today.getFullYear()
  if (new Date(year, month, day) < today) year += 1

  const years = year - joined.getUTCFullYear()
  return years >= 1 ? `${years} Year${years === 1 ? '' : 's'}` : ''
}

/* ---------- small UI pieces ---------- */

// Collapsible section. Click anywhere on the title row to open / close.
function Step({
  n, title, hint, summary, open, onToggle, action, children,
}: {
  n: number
  title: string
  hint?: string
  summary?: string
  open: boolean
  onToggle: () => void
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="rounded-2xl border border-border bg-card shadow-sm">
      <header className="flex items-center gap-2 p-3 md:px-4">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{n}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold leading-tight text-foreground">{title}</span>
            {open ? (
              hint && <span className="mt-0.5 block text-[11px] text-muted-foreground">{hint}</span>
            ) : (
              summary && <span className="mt-0.5 block truncate text-[11px] text-primary/80">{summary}</span>
            )}
          </span>
        </button>
        {open && action}
        <button
          type="button"
          onClick={onToggle}
          aria-label={open ? `Collapse ${title}` : `Expand ${title}`}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </header>
      {open && <div className="space-y-3 border-t border-border px-4 pb-4 pt-3">{children}</div>}
    </section>
  )
}

function SubLabel({ children }: { children: React.ReactNode }) {
  return <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">{children}</p>
}

function Field({ label, className = '', children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-[11px] font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  )
}

function ResetLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
      <RotateCcw className="h-3 w-3" /> {children}
    </button>
  )
}

function FontSelect({
  value, onChange, placeholder,
}: { value: string | null; onChange: (v: string | null) => void; placeholder: string }) {
  return (
    <select value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} className={inputCls}>
      <option value="">{placeholder}</option>
      {(['sans', 'serif', 'script'] as FontKind[]).map((k) => (
        <optgroup key={k} label={KIND_LABEL[k]}>
          {FONT_LIST.filter((f) => f.kind === k).map((f) => (
            <option key={f.id} value={f.id}>{f.label}</option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}

function SizeSlider({
  value, onChange, min = 60, max = 150,
}: { value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  return (
    <div className="flex h-[38px] items-center gap-2">
      <input
        type="range"
        min={min}
        max={max}
        step={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 flex-1 cursor-pointer accent-[hsl(var(--primary))]"
      />
      <span className="w-10 text-right text-[11px] tabular-nums text-muted-foreground">{value}%</span>
    </div>
  )
}

// One text element on the image: its words (optional), font family and font size.
function TextControl({
  label, value, onValue, maxLength, placeholder, font, onFont, fontPlaceholder, pct, onPct, onReset, dirty, note,
}: {
  label: string
  value?: string
  onValue?: (v: string) => void
  maxLength?: number
  placeholder?: string
  font: string | null
  onFont: (v: string | null) => void
  fontPlaceholder: string
  pct: number
  onPct: (v: number) => void
  onReset: () => void
  dirty: boolean
  note?: string
}) {
  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-semibold text-foreground">{label}</p>
        {dirty && <ResetLink onClick={onReset}>Reset</ResetLink>}
      </div>
      {onValue && (
        <input
          value={value ?? ''}
          onChange={(e) => onValue(e.target.value)}
          maxLength={maxLength}
          placeholder={placeholder}
          className={`${inputCls} mb-2`}
        />
      )}
      {note && <p className="mb-2 text-[10px] text-muted-foreground">{note}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Font family">
          <FontSelect value={font} onChange={onFont} placeholder={fontPlaceholder} />
        </Field>
        <Field label="Font size">
          <SizeSlider value={pct} onChange={onPct} />
        </Field>
      </div>
    </div>
  )
}

function TemplateThumb({ t }: { t: (typeof TEMPLATE_LIST)[number] }) {
  const radius = t.frame === 'circle' ? '9999px' : t.frame === 'round' ? '8px' : '3px'
  return (
    <div className="flex h-16 w-full flex-col items-center justify-center gap-1.5 overflow-hidden rounded-md border border-border/60" style={{ background: t.bg }}>
      <div className="h-6 w-6" style={{ background: t.accent, borderRadius: radius, transform: t.frame === 'diamond' ? 'rotate(45deg)' : undefined }} />
      <div className="h-1 w-2/3 rounded" style={{ background: t.accent, opacity: 0.7 }} />
    </div>
  )
}

function LayoutThumb({ id }: { id: LayoutId }) {
  const bar = 'h-1 rounded bg-foreground/30'
  if (id === 'split') {
    return (
      <div className="flex h-14 w-full overflow-hidden rounded-md border border-border/60 bg-muted/40">
        <div className="w-2/5 bg-primary/40" />
        <div className="flex flex-1 flex-col justify-center gap-1 p-1.5">
          <div className={`${bar} w-3/4`} />
          <div className={`${bar} w-1/2`} />
        </div>
      </div>
    )
  }
  if (id === 'poster') {
    return (
      <div className="relative h-14 w-full overflow-hidden rounded-md border border-border/60 bg-primary/35">
        <div className="absolute inset-x-0 bottom-0 space-y-1 bg-gradient-to-t from-black/50 to-transparent p-1.5">
          <div className="h-1 w-2/3 rounded bg-white/80" />
          <div className="h-1 w-1/3 rounded bg-white/60" />
        </div>
      </div>
    )
  }
  return (
    <div className="flex h-14 w-full flex-col items-center justify-center gap-1 rounded-md border border-border/60 bg-muted/40">
      <div className="h-5 w-5 rounded bg-primary/40" />
      <div className={`${bar} w-1/2`} />
      <div className={`${bar} w-1/3`} />
    </div>
  )
}

/* ---------- employees ---------- */

function useEmployeeSearch(query: string) {
  const [employees, setEmployees] = useState<EmployeeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const ctrl = new AbortController()
    const t = setTimeout(async () => {
      try {
        setLoading(true)
        const res = await fetch(`/api/employees?q=${encodeURIComponent(query.trim())}`, { signal: ctrl.signal })
        const data = await res.json()
        if (!data.success) throw new Error(data.error || 'Could not load employees')
        setEmployees(data.employees)
        setError('')
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setError(e instanceof Error ? e.message : 'Could not load employees')
      } finally {
        if (!ctrl.signal.aborted) setLoading(false)
      }
    }, query ? 300 : 0)
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [query])

  return { employees, loading, error }
}

/* ---------- main ---------- */

export function EmployeePostStudio() {
  const router = useRouter()
  const params = useSearchParams()
  const platforms = useMemo(() => (params.get('platforms') || '').split(',').filter(Boolean), [params])
  const limit = captionLimit(platforms)

  /* Collapsible sections (all open by default) */
  const [openSteps, setOpenSteps] = useState<Record<number, boolean>>({ 1: true, 2: true, 3: true, 4: true, 5: true, 6: true })
  const toggleStep = (n: number) => setOpenSteps((p) => ({ ...p, [n]: !p[n] }))
  const allOpen = Array.from({ length: STEP_COUNT }, (_, i) => i + 1).every((n) => openSteps[n])
  const setAllSteps = (open: boolean) =>
    setOpenSteps(Object.fromEntries(Array.from({ length: STEP_COUNT }, (_, i) => [i + 1, open])) as Record<number, boolean>)

  /* 1. Occasion */
  const [occasionId, setOccasionId] = useState<OccasionId>(OCCASION_LIST[0].id)
  const occasion = OCCASIONS[occasionId]

  /* 2. Template: independent of the occasion. Only the list of choices depends on it. */
  const [templateId, setTemplateId] = useState<TemplateId>(DEFAULT_TEMPLATE)
  const availableTemplates = useMemo(() => templatesForOccasion(occasionId), [occasionId])
  const isClassic = templateId === 'classic'
  const textKeys = textKeysFor(templateId)
  const templateLabel = TEMPLATE_LIST.find((t) => t.id === templateId)?.label ?? ''

  // Logo: works for every template; remembered per template
  const [logoByTemplate, setLogoByTemplate] = useState<Record<string, LogoId>>({})
  const logoId: LogoId = logoByTemplate[templateId] ?? defaultLogoFor(templateId)
  const setLogoId = (id: LogoId) => setLogoByTemplate((p) => ({ ...p, [templateId]: id }))

  /* 3. Employee (first employee is auto-selected) */
  const [query, setQuery] = useState('')
  const { employees, loading: empLoading, error: empError } = useEmployeeSearch(query)
  const [employee, setEmployee] = useState<EmployeeItem | null>(null)
  const [nameEdit, setNameEdit] = useState<string | null>(null)
  const [designationEdit, setDesignationEdit] = useState<string | null>(null)
  const [customPhoto, setCustomPhoto] = useState<string | null>(null)
  const autoPicked = useRef(false)

  useEffect(() => {
    if (autoPicked.current || employee || query || !employees.length) return
    autoPicked.current = true
    setEmployee(employees[0])
  }, [employees, employee, query])

  const nameValue = nameEdit ?? employee?.name ?? ''
  const designationValue = designationEdit ?? employee?.designation ?? ''
  const name = nameValue.trim()
  const designation = designationValue.trim()

  /* 4. Design: fixed defaults that never follow the occasion. They change only when the user picks something. */
  const [layoutSel, setLayoutSel] = useState<LayoutId | null>(null)
  const [bgSel, setBgSel] = useState<string | null>(null)
  const [bgColor, setBgColor] = useState<string | null>(null)
  const [decorSel, setDecorSel] = useState<DecorId | null>(null)
  const [format, setFormat] = useState<FormatId>('square')

  const layout = layoutSel ?? DEFAULT_LAYOUT
  const bgId = bgSel ?? DEFAULT_BG_ID
  const decor = decorSel ?? DEFAULT_DECOR
  const styleChanged = layoutSel !== null || bgSel !== null || bgColor !== null || decorSel !== null

  /* 5. Text on image + fonts */
  const [headlineEdit, setHeadlineEdit] = useState<string | null>(null)
  const [sublineEdit, setSublineEdit] = useState<string | null>(null)
  const [badgeEdit, setBadgeEdit] = useState<string | null>(null)
  const [scriptEdit, setScriptEdit] = useState<string | null>(null)
  const headline = headlineEdit ?? occasion.defaultHeadline
  const subline = sublineEdit ?? occasion.templateSublines?.[templateId] ?? occasion.defaultSubline
  const script = scriptEdit ?? OCCASION_SCRIPT[occasionId]
  // Work anniversary: auto-filled from the joining date. Marriage anniversary: typed by hand.
  const badge = occasion.needsBadge
    ? badgeEdit ?? (occasion.badgeFromJoining ? yearsBadge(employee?.joiningDate) : '')
    : ''
  const textChanged = headlineEdit !== null || sublineEdit !== null || badgeEdit !== null || scriptEdit !== null

  const [globalFont, setGlobalFont] = useState<string | null>(null)
  const [globalPct, setGlobalPct] = useState(100)
  const [elFont, setElFont] = useState<Partial<Record<TextKey, string | null>>>({})
  const [elPct, setElPct] = useState<Partial<Record<TextKey, number>>>({})
  const [logoPct, setLogoPct] = useState(100)

  const fontsTouched =
    globalFont !== null || globalPct !== 100 ||
    Object.values(elFont).some(Boolean) || Object.values(elPct).some((v) => v !== undefined && v !== 100)

  const resetFonts = () => {
    setGlobalFont(null)
    setGlobalPct(100)
    setElFont({})
    setElPct({})
  }

  const logoTouched = logoPct !== 100 || logoId !== defaultLogoFor(templateId)
  const resetLogo = () => {
    setLogoPct(100)
    setLogoByTemplate((p) => {
      const next = { ...p }
      delete next[templateId]
      return next
    })
  }

  const resetElement = (k: TextKey) => {
    setElFont((p) => ({ ...p, [k]: null }))
    setElPct((p) => ({ ...p, [k]: 100 }))
  }

  // Final per-element style sent to the server: element override > "all text" setting > template default.
  const styles = useMemo<TextStyles>(() => {
    const out = {} as TextStyles
    for (const k of TEXT_KEYS) {
      out[k] = {
        font: elFont[k] || (k === 'script' ? null : globalFont),
        scale: Math.round((globalPct / 100) * ((elPct[k] ?? 100) / 100) * 100) / 100,
      }
    }
    return out
  }, [elFont, elPct, globalFont, globalPct])

  // Which text boxes are shown in "Text & fonts", in reading order.
  const textControls: {
    key: TextKey
    value?: string
    onValue?: (v: string) => void
    maxLength?: number
    placeholder?: string
    note?: string
  }[] = [
      { key: 'script', value: script, onValue: setScriptEdit, maxLength: 30, placeholder: 'e.g. Congratulations' },
      { key: 'headline', value: headline, onValue: setHeadlineEdit, maxLength: 40, placeholder: 'Headline' },
      { key: 'message', value: subline, onValue: setSublineEdit, maxLength: 200, placeholder: 'Message' },
      { key: 'name', note: 'Name text is changed in step 3 (Employee).' },
      { key: 'role', note: 'Designation text is changed in step 3 (Employee).' },
    ]

  /* 6. Caption: samples first, AI only on click */
  const [includeEmoji, setIncludeEmoji] = useState(true)
  const [includeHashtags, setIncludeHashtags] = useState(true)
  const [aiVariants, setAiVariants] = useState<string[]>([])
  const [selectedKey, setSelectedKey] = useState('sample-0')
  const [customCaption, setCustomCaption] = useState<string | null>(null)
  const [tone, setTone] = useState('professional')
  const [details, setDetails] = useState('')
  const [withImageText, setWithImageText] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [copied, setCopied] = useState(false)

  const years = occasion.needsBadge && badge ? badge.toLowerCase() : ''
  const ctx = useMemo(() => buildCaptionContext(name, designation, years), [name, designation, years])

  const options = useMemo(() => {
    const o = { emoji: includeEmoji, hashtags: includeHashtags }
    return [
      ...aiVariants.map((t, i) => ({ key: `ai-${i}`, label: `AI ${i + 1}`, text: applyCaptionOptions(t, o) })),
      ...occasion.captions.map((fn, i) => ({ key: `sample-${i}`, label: `Sample ${i + 1}`, text: applyCaptionOptions(fn(ctx), o) })),
    ]
  }, [aiVariants, occasion, ctx, includeEmoji, includeHashtags])

  const picked = options.find((o) => o.key === selectedKey) ?? options[0]
  const caption = customCaption ?? picked?.text ?? ''
  const overLimit = caption.length > limit

  /* Preview */
  const payload = useMemo(
    () =>
      name
        ? {
          occasionId, template: templateId, layout, decor, format, bgId, bgColor,
          employeeId: employee?.id ?? null,
          name, designation, headline, subline, badge, script,
          styles, logoScale: logoPct / 100,
          logoId,
          photoDataUri: customPhoto,
        }
        : null,
    [occasionId, templateId, layout, decor, format, bgId, bgColor, employee, name, designation, headline, subline, badge, script, styles, logoPct, logoId, customPhoto]
  )
  const preview = useImagePreview(payload)
  const updating = preview.loading || (payload !== null && !preview.settled)

  const [error, setError] = useState('')
  const [applying, setApplying] = useState(false)

  /* ---------- handlers ---------- */

  const pickOccasion = (id: OccasionId) => {
    setOccasionId(id)
    // Keep the chosen template; only fall back to Classic if it is not offered for this occasion.
    setTemplateId((prev) => (isTemplateAvailable(prev, id) ? prev : DEFAULT_TEMPLATE))
    // Only the post text follows the occasion
    setHeadlineEdit(null)
    setSublineEdit(null)
    setBadgeEdit(null)
    setScriptEdit(null)
    setAiVariants([])
    setSelectedKey('sample-0')
    setCustomCaption(null)
    setAiError('')
  }

  const pickEmployee = (e: EmployeeItem) => {
    setEmployee(e)
    setNameEdit(null)
    setDesignationEdit(null)
    setBadgeEdit(null)
    setCustomPhoto(null)
  }

  const resetStyle = () => {
    setLayoutSel(null)
    setBgSel(null)
    setBgColor(null)
    setDecorSel(null)
  }

  const handlePhoto = async (file: File | undefined) => {
    if (!file) return
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return setError('Photo must be PNG, JPG or WebP')
    if (file.size > MAX_PHOTO_BYTES) return setError('Photo must be under 5MB')
    try {
      setError('')
      setCustomPhoto(await fileToSquareJpegDataUri(file))
    } catch {
      setError('Could not read that photo')
    }
  }

  const generateWithAi = async () => {
    if (!name) return setAiError('Select an employee first')
    try {
      setAiLoading(true)
      setAiError('')
      const res = await fetch('/api/ai/generate-employee-post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          occasionId, name, designation, tone, platforms,
          includeEmoji, includeHashtags, withImageText,
          details: [
            details,
            years && (occasionId === 'marriage' ? `Marriage anniversary: ${years}` : `Work anniversary: ${years}`),
          ].filter(Boolean).join('. '),
        }),
      })
      const data = await res.json()
      if (!data.success) throw new Error(data.error || 'Generation failed')
      setAiVariants(data.variants.map((v: { text: string }) => v.text))
      setSelectedKey('ai-0')
      setCustomCaption(null)
      if (withImageText) {
        if (data.headline) setHeadlineEdit(data.headline)
        if (data.subline) setSublineEdit(data.subline)
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Generation failed')
    } finally {
      setAiLoading(false)
    }
  }

  const copyCaption = async () => {
    try {
      await navigator.clipboard.writeText(caption)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setError('Could not copy')
    }
  }

  const goBack = () => (window.history.length > 1 ? router.back() : router.push('/compose'))

  const useInPost = async () => {
    const blob = preview.getBlob()
    if (!blob || updating) return
    try {
      setApplying(true)
      setError('')
      await saveEmployeePost(caption, await pngToJpegBlob(blob))
      router.push('/compose')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add to post')
      setApplying(false)
    }
  }

  const { w: fw, h: fh } = FORMATS[format]
  const downloadName = `employee-post-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'image'}.png`

  /* Short text shown on a collapsed section */
  const summaries: Record<number, string> = {
    1: `${occasion.emoji} ${occasion.label}`,
    2: templateLabel,
    3: name ? `${name}${designation ? ` · ${designation}` : ''}` : 'No employee selected',
    4: `${FORMATS[format].label}${isClassic ? ` · ${LAYOUT_LIST.find((l) => l.id === layout)?.label ?? ''}` : ''} · Logo ${logoId.slice(-1)}`,
    5: `“${script}” · ${headline}`,
    6: `${caption.length} / ${limit} characters${aiVariants.length ? ' · AI captions ready' : ''}`,
  }

  /* ---------- UI ---------- */

  return (
    <div className="mx-auto w-full max-w-6xl p-4 md:p-6">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={goBack}
          className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted/50"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-semibold leading-tight text-foreground">Employee Post Studio</h1>
          <p className="text-xs text-muted-foreground">Everything is pre-selected. Change anything and the preview updates automatically.</p>
        </div>
        <button
          type="button"
          onClick={() => setAllSteps(!allOpen)}
          className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted/50"
        >
          {allOpen ? <><ChevronUp className="h-3.5 w-3.5" /> Collapse all</> : <><ChevronDown className="h-3.5 w-3.5" /> Expand all</>}
        </button>
      </div>

      <ScheduledAutoPosts />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* ===== Controls ===== */}
        <div className="order-last space-y-3 lg:order-first">
          {/* 1. Occasion */}
          <Step n={1} title="Occasion" hint="What are we celebrating? This changes the text and captions. Your template and design stay the same." summary={summaries[1]} open={openSteps[1]} onToggle={() => toggleStep(1)}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {OCCASION_LIST.map((o) => {
                const active = occasionId === o.id
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => pickOccasion(o.id)}
                    aria-pressed={active}
                    className={`flex items-center gap-2.5 rounded-xl border p-2 text-left transition-all ${active ? 'border-primary/50 bg-primary/5 ring-1 ring-primary/20' : 'border-border hover:bg-muted/40'
                      }`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-lg" style={{ background: BG_THEMES[o.defaultBg].bg }}>
                      {o.emoji}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold text-foreground">{o.label}</span>
                      <span className="block truncate text-[10px] text-muted-foreground">{o.description}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </Step>

          {/* 2. Template */}
          <Step
            n={2}
            title="Template"
            hint={`${availableTemplates.length} template${availableTemplates.length === 1 ? '' : 's'} available for ${occasion.label}. Your choice stays when you change the occasion.`}
            summary={summaries[2]}
            open={openSteps[2]}
            onToggle={() => toggleStep(2)}
          >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {availableTemplates.map((t) => {
                const active = templateId === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTemplateId(t.id)}
                    aria-pressed={active}
                    className={`relative rounded-xl border p-2 text-left transition-all ${active ? 'border-primary/50 bg-primary/5 ring-1 ring-primary/20' : 'border-border hover:bg-muted/40'}`}
                  >
                    {active && (
                      <span className="absolute right-1.5 top-1.5 z-10 flex h-4 w-4 items-center justify-center rounded-full bg-primary">
                        <Check className="h-3 w-3 text-primary-foreground" />
                      </span>
                    )}
                    <TemplateThumb t={t} />
                    <span className="mt-1.5 block text-xs font-semibold text-foreground">{t.label}</span>
                    <span className="block truncate text-[10px] text-muted-foreground">{t.hint}</span>
                  </button>
                )
              })}
            </div>
          </Step>

          {/* 3. Employee */}
          <Step n={3} title="Employee" hint="Most recent joiners are listed first." summary={summaries[3]} open={openSteps[3]} onToggle={() => toggleStep(3)}>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name..." className={`${inputCls} pl-9`} />
              {empLoading && <Loader2 className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />}
            </div>

            <div className="max-h-56 divide-y divide-border overflow-y-auto rounded-lg border border-border">
              {empError ? (
                <p className="px-3 py-3 text-xs text-destructive">{empError}</p>
              ) : employees.length === 0 && !empLoading ? (
                <p className="px-3 py-3 text-xs text-muted-foreground">No employees found</p>
              ) : (
                employees.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => pickEmployee(e)}
                    className={`flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-muted/50 ${employee?.id === e.id ? 'bg-primary/5' : ''}`}
                  >
                    {e.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={e.photoUrl} alt="" className="h-8 w-8 rounded-full bg-muted object-cover" />
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground">
                        {e.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-foreground">{e.name}</span>
                      {e.designation && <span className="block truncate text-[11px] text-muted-foreground">{e.designation}</span>}
                    </span>
                    {employee?.id === e.id && <Check className="h-3.5 w-3.5 text-primary" />}
                  </button>
                ))
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input value={nameValue} onChange={(e) => setNameEdit(e.target.value)} placeholder="Full name" maxLength={60} className={inputCls} />
              <input
                value={designationValue}
                onChange={(e) => setDesignationEdit(e.target.value)}
                placeholder={occasion.id === 'promotion' ? 'New designation' : 'Designation'}
                maxLength={60}
                className={inputCls}
              />
            </div>

            <div className="flex items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-primary hover:underline">
                <Upload className="h-3.5 w-3.5" />
                {customPhoto ? 'Photo uploaded (click to replace)' : 'Use a different photo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    void handlePhoto(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
              </label>
              {customPhoto && (
                <button type="button" onClick={() => setCustomPhoto(null)} className="text-[11px] text-muted-foreground underline">
                  Use profile photo
                </button>
              )}
            </div>
          </Step>

          {/* 4. Design */}
          <Step
            n={4}
            title="Design"
            hint={isClassic ? 'Pick layout, background, logo and format.' : 'Pick the logo and image format.'}
            summary={summaries[4]}
            open={openSteps[4]}
            onToggle={() => toggleStep(4)}
            action={styleChanged && isClassic ? <ResetLink onClick={resetStyle}>Reset</ResetLink> : undefined}
          >
            {/* {isClassic ? (
              <>
                <div>
                  <SubLabel>Layout (how the content is arranged)</SubLabel>
                  <div className="grid grid-cols-3 gap-2">
                    {LAYOUT_LIST.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setLayoutSel(l.id)}
                        className={`rounded-xl border p-2 text-left transition-all ${layout === l.id ? 'border-primary/50 bg-primary/5 ring-1 ring-primary/20' : 'border-border hover:bg-muted/40'
                          }`}
                      >
                        <LayoutThumb id={l.id} />
                        <span className="mt-1.5 block text-xs font-semibold text-foreground">{l.label}</span>
                        <span className="block truncate text-[10px] text-muted-foreground">{l.hint}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <SubLabel>Background colour</SubLabel>
                  <div className="flex flex-wrap items-center gap-2">
                    {BG_THEME_LIST.map((t) => {
                      const active = !bgColor && bgId === t.id
                      return (
                        <button
                          key={t.id}
                          type="button"
                          title={t.label}
                          aria-label={`${t.label} background`}
                          onClick={() => { setBgSel(t.id); setBgColor(null) }}
                          className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform hover:scale-110 ${active ? 'border-foreground' : 'border-border'
                            }`}
                          style={{ background: t.bg }}
                        >
                          {active && <Check className="h-4 w-4" style={{ color: t.text }} />}
                        </button>
                      )
                    })}
                    <label
                      title="Custom colour"
                      className={`relative h-9 w-9 cursor-pointer overflow-hidden rounded-full border-2 ${bgColor ? 'border-foreground' : 'border-border'}`}
                      style={{ background: bgColor ?? 'conic-gradient(#f43f5e,#f59e0b,#10b981,#3b82f6,#a855f7,#f43f5e)' }}
                    >
                      <input
                        type="color"
                        value={bgColor ?? '#1d4ed8'}
                        onChange={(e) => setBgColor(e.target.value)}
                        className="absolute inset-0 cursor-pointer opacity-0"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <SubLabel>Background pattern</SubLabel>
                  <div className="flex flex-wrap gap-1.5">
                    {DECOR_LIST.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDecorSel(d.id)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${decor === d.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:bg-muted/50'
                          }`}
                      >
                        <span className="mr-1">{d.icon}</span>
                        {d.label}
                      </button>
                    ))}
                  </div>
                  {layout === 'poster' && (
                    <p className="mt-1.5 text-[10px] text-muted-foreground">Poster uses the photo as background, so the pattern shows only when there is no photo.</p>
                  )}
                </div>
              </>
            ) : (
              <p className="rounded-lg bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
                This template has its own colours and layout. Choose <b>Classic</b> to customise them.
              </p>
            )} */}

            {/* Logo: available for every template */}
            <div className="rounded-xl border border-border bg-background p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold text-foreground">Logo</p>
                {logoTouched && <ResetLink onClick={resetLogo}>Reset</ResetLink>}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {LOGO_OPTIONS.map((id) => {
                  const active = logoId === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setLogoId(id)}
                      aria-pressed={active}
                      className={`relative flex h-16 items-center justify-center rounded-lg border bg-white px-4 transition-all ${active ? 'border-primary ring-2 ring-primary/40' : 'border-border hover:border-primary/40'}`}
                    >
                      {active && (
                        <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary">
                          <Check className="h-3 w-3 text-primary-foreground" />
                        </span>
                      )}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/image/temp/logo/${id}.png`} alt={`Logo ${id.slice(-1)}`} className="h-10 w-auto object-contain" />
                    </button>
                  )
                })}
              </div>
              <Field label="Logo size" className="mt-3">
                <SizeSlider value={logoPct} onChange={setLogoPct} min={60} max={180} />
              </Field>
            </div>

            <div>
              <SubLabel>Format</SubLabel>
              <div className="inline-flex rounded-lg border border-border bg-muted/30 p-0.5">
                {(Object.keys(FORMATS) as FormatId[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormat(f)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${format === f ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    {FORMATS[f].label} <span className="text-[10px] opacity-60">{FORMATS[f].hint}</span>
                  </button>
                ))}
              </div>
            </div>
          </Step>

          {/* 5. Text & fonts */}
          <Step
            n={5}
            title="Text & fonts"
            hint="Every text has its own words, font family and font size."
            summary={summaries[5]}
            open={openSteps[5]}
            onToggle={() => toggleStep(5)}
            action={
              textChanged || fontsTouched ? (
                <ResetLink
                  onClick={() => {
                    setHeadlineEdit(null); setSublineEdit(null); setBadgeEdit(null); setScriptEdit(null)
                    resetFonts()
                  }}
                >
                  Reset all
                </ResetLink>
              ) : undefined
            }
          >
            {/* Each text element: words + font + size */}
            <div className="space-y-2.5">
              {textControls
                .filter((c) => textKeys.includes(c.key))
                .map((c) => {
                  const dirty = !!elFont[c.key] || (elPct[c.key] ?? 100) !== 100
                  return (
                    <TextControl
                      key={c.key}
                      label={TEXT_KEY_LABEL[c.key]}
                      value={c.value}
                      onValue={c.onValue}
                      maxLength={c.maxLength}
                      placeholder={c.placeholder}
                      note={c.note}
                      font={elFont[c.key] ?? null}
                      onFont={(v) => setElFont((p) => ({ ...p, [c.key]: v }))}
                      fontPlaceholder={c.key !== 'script' && globalFont ? 'Same as all text' : 'Template default'}
                      pct={elPct[c.key] ?? 100}
                      onPct={(v) => setElPct((p) => ({ ...p, [c.key]: v }))}
                      dirty={dirty}
                      onReset={() => resetElement(c.key)}
                    />
                  )
                })}

              {occasion.needsBadge && (
                <div className="rounded-xl border border-border bg-background p-3">
                  <p className="mb-2 text-xs font-semibold text-foreground">Badge</p>
                  <input
                    value={badge}
                    onChange={(e) => setBadgeEdit(e.target.value)}
                    maxLength={20}
                    placeholder={occasion.badgeFromJoining ? '3 Years' : '10 Years'}
                    className={inputCls}
                  />
                  <p className="mt-1.5 text-[10px] text-muted-foreground">
                    {occasion.badgeFromJoining
                      ? <>Auto-filled from the joining date, e.g. &quot;3 Years&quot;.</>
                      : <>Type the number of years, e.g. &quot;10 Years&quot;. Leave empty to hide the medal.</>}
                  </p>
                </div>
              )}
            </div>

            {/* Apply to everything at once */}
            <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-3">
              <p className="text-xs font-semibold text-foreground">Apply to all text at once</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Font for all text">
                  <FontSelect value={globalFont} onChange={setGlobalFont} placeholder="Template default" />
                </Field>
                <Field label="Size of all text">
                  <SizeSlider value={globalPct} onChange={setGlobalPct} />
                </Field>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Individual sizes above are applied on top of &quot;Size of all text&quot;. If a long text no longer fits, reduce its size a little. Logo size is in step 4 (Design).
              </p>
            </div>
          </Step>

          {/* 6. Caption */}
          <Step n={6} title="Caption" hint="Ready-made captions use the employee's details. No AI needed." summary={summaries[6]} open={openSteps[6]} onToggle={() => toggleStep(6)}>
            <div className="flex flex-wrap items-center gap-1.5">
              {options.map((o) => (
                <button
                  key={o.key}
                  type="button"
                  onClick={() => { setSelectedKey(o.key); setCustomCaption(null) }}
                  className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${picked?.key === o.key ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:bg-muted/50'
                    }`}
                >
                  {o.label}
                </button>
              ))}
              <span className="ml-auto flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-muted-foreground">
                  <input type="checkbox" checked={includeEmoji} onChange={(e) => setIncludeEmoji(e.target.checked)} /> Emoji
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-muted-foreground">
                  <input type="checkbox" checked={includeHashtags} onChange={(e) => setIncludeHashtags(e.target.checked)} /> Hashtags
                </label>
              </span>
            </div>

            <textarea
              value={caption}
              onChange={(e) => setCustomCaption(e.target.value)}
              rows={9}
              className={`${inputCls} resize-y leading-relaxed`}
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button type="button" onClick={copyCaption} className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
                  {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {copied ? 'Copied' : 'Copy'}
                </button>
                {customCaption !== null && <ResetLink onClick={() => setCustomCaption(null)}>Undo my edits</ResetLink>}
              </div>
              <p className={`text-[11px] ${overLimit ? 'text-destructive' : 'text-muted-foreground'}`}>
                {caption.length} / {limit}
              </p>
            </div>

            {/* AI is opt-in */}
            <div className="space-y-2 rounded-xl border border-dashed border-primary/30 bg-primary/5 p-3">
              <p className="text-xs font-medium text-foreground">Not happy with these? Write new ones with AI</p>
              <div className="flex flex-wrap gap-1.5">
                {TONES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${tone === t ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground hover:bg-muted/50'
                      }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                rows={2}
                placeholder="Optional: real facts to mention (AI won't invent any)"
                className={`${inputCls} resize-none`}
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground">
                <input type="checkbox" checked={withImageText} onChange={(e) => setWithImageText(e.target.checked)} />
                Also rewrite the headline and message on the image
              </label>
              <button
                type="button"
                onClick={generateWithAi}
                disabled={aiLoading || !name}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-primary/40 bg-background py-2 text-xs font-medium text-primary hover:bg-primary/5 disabled:opacity-50"
              >
                {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {aiVariants.length ? 'Write again with AI' : 'Write with AI'}
              </button>
              {aiError && <p className="text-[11px] text-destructive">{aiError}</p>}
              <p className="text-[10px] text-muted-foreground">Uses one AI request per click. Nothing runs automatically.</p>
            </div>
          </Step>
        </div>

        {/* ===== Preview ===== */}
        <aside className="order-first self-start lg:sticky lg:top-4 lg:order-last">
          <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-foreground">Live preview</p>
              <span className={`inline-flex items-center gap-1 text-[11px] ${updating ? 'text-primary' : 'text-muted-foreground'}`}>
                {updating ? <><Loader2 className="h-3 w-3 animate-spin" /> Updating...</> : preview.url ? <><Check className="h-3 w-3" /> Up to date</> : null}
              </span>
            </div>

            <div
              className="relative mx-auto flex w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/20"
              style={{ aspectRatio: `${fw} / ${fh}`, maxHeight: '70vh' }}
            >
              {preview.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview.url}
                  alt="Generated post preview"
                  className={`h-full w-full object-contain transition-opacity ${updating ? 'opacity-60' : 'opacity-100'}`}
                />
              ) : (
                <div className="px-6 text-center text-muted-foreground">
                  <ImageIcon className="mx-auto mb-2 h-8 w-8 opacity-40" />
                  <p className="text-xs">{name ? 'Creating your preview...' : 'Select an employee to see the preview'}</p>
                </div>
              )}
              {updating && preview.url && (
                <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-background/90 px-2 py-1 text-[10px] text-primary shadow">
                  <Loader2 className="h-3 w-3 animate-spin" /> Updating
                </span>
              )}
            </div>

            {(error || preview.error) && (
              <div className="flex items-start justify-between gap-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                <span>{error || preview.error}</span>
                {preview.error && (
                  <button type="button" onClick={preview.refresh} className="shrink-0 font-medium underline">
                    Retry
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={useInPost}
              disabled={!preview.url || updating || applying}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {applying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Use in post
            </button>

            <div className="flex gap-2">
              {preview.url && (
                <a
                  href={preview.url}
                  download={downloadName}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border py-2 text-xs font-medium hover:bg-muted/50"
                >
                  <Download className="h-3.5 w-3.5" /> Download PNG
                </a>
              )}
              <button
                type="button"
                onClick={preview.refresh}
                disabled={!payload || preview.loading}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-border py-2 text-xs font-medium hover:bg-muted/50 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${preview.loading ? 'animate-spin' : ''}`} /> Refresh
              </button>
            </div>

            {overLimit && <p className="text-[11px] text-destructive">Caption is over the selected platforms&apos; limit ({limit}).</p>}
          </div>
        </aside>
      </div>
    </div>
  )
}