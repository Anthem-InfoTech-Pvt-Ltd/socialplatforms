// lib/employee-post/fonts.ts
// Pure data + helpers. Safe to import on both client and server.

export type FontKind = 'sans' | 'serif' | 'script'

export interface FontDef {
  id: string
  label: string // also the family name used inside the rendered image
  kind: FontKind
  pkg: string // fontsource package on jsDelivr
  weights: (400 | 700)[]
}

export const FONT_LIST: FontDef[] = [
  { id: 'inter', label: 'Inter', kind: 'sans', pkg: 'inter@5.0.8', weights: [400, 700] },
  { id: 'poppins', label: 'Poppins', kind: 'sans', pkg: 'poppins@5', weights: [400, 700] },
  { id: 'montserrat', label: 'Montserrat', kind: 'sans', pkg: 'montserrat@5', weights: [400, 700] },
  { id: 'raleway', label: 'Raleway', kind: 'sans', pkg: 'raleway@5', weights: [400, 700] },
  { id: 'roboto', label: 'Roboto', kind: 'sans', pkg: 'roboto@5', weights: [400, 700] },
  { id: 'oswald', label: 'Oswald', kind: 'sans', pkg: 'oswald@5', weights: [400, 700] },
  { id: 'playfair', label: 'Playfair Display', kind: 'serif', pkg: 'playfair-display@5', weights: [400, 700] },
  { id: 'lora', label: 'Lora', kind: 'serif', pkg: 'lora@5', weights: [400, 700] },
  { id: 'merriweather', label: 'Merriweather', kind: 'serif', pkg: 'merriweather@5', weights: [400, 700] },
  { id: 'dancing', label: 'Dancing Script', kind: 'script', pkg: 'dancing-script@5', weights: [400, 700] },
  { id: 'greatvibes', label: 'Great Vibes', kind: 'script', pkg: 'great-vibes@5', weights: [400] },
  { id: 'pacifico', label: 'Pacifico', kind: 'script', pkg: 'pacifico@5', weights: [400] },
  { id: 'caveat', label: 'Caveat', kind: 'script', pkg: 'caveat@5', weights: [400, 700] },
]

export const FONT_BY_ID: Record<string, FontDef> = Object.fromEntries(FONT_LIST.map((f) => [f.id, f]))

export const KIND_LABEL: Record<FontKind, string> = {
  sans: 'Clean (sans-serif)',
  serif: 'Classic (serif)',
  script: 'Handwriting / script',
}

/* ---------------- Text elements ---------------- */

export type TextKey = 'script' | 'headline' | 'name' | 'role' | 'message'
export const TEXT_KEYS: TextKey[] = ['script', 'headline', 'name', 'role', 'message']
export const TEXT_KEY_LABEL: Record<TextKey, string> = {
  script: 'Big greeting',
  headline: 'Headline',
  name: 'Name',
  role: 'Designation',
  message: 'Message',
}

export interface TextStyle {
  font: string | null // font id, null = template default
  scale: number // 1 = normal
}
export type TextStyles = Record<TextKey, TextStyle>

export const SCALE_MIN = 0.6
export const SCALE_MAX = 1.6

export const defaultStyles = (): TextStyles => ({
  script: { font: null, scale: 1 },
  headline: { font: null, scale: 1 },
  name: { font: null, scale: 1 },
  role: { font: null, scale: 1 },
  message: { font: null, scale: 1 },
})

// Which text elements a template actually shows.
export function textKeysFor(templateId: string): TextKey[] {
  if (templateId === 'classic' || templateId === 'cream') return ['headline', 'name', 'role', 'message']
  return ['script', 'headline', 'name', 'role', 'message']
}

// Server-side: never trust the client's style object.
export function sanitizeStyles(raw: unknown): TextStyles {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>
  const out = defaultStyles()
  for (const k of TEXT_KEYS) {
    const s = src[k]
    if (!s || typeof s !== 'object') continue
    if (typeof s.font === 'string' && FONT_BY_ID[s.font]) out[k].font = s.font
    const n = Number(s.scale)
    if (Number.isFinite(n)) out[k].scale = Math.min(SCALE_MAX, Math.max(SCALE_MIN, n))
  }
  return out
}

// fontFamily + fontSize for one text element. `base` is the template's own size.
export function textStyle(styles: TextStyles, key: TextKey, base: number, defaultFamily: string) {
  const s = styles[key]
  const family = s.font ? FONT_BY_ID[s.font]?.label ?? defaultFamily : defaultFamily
  return { fontFamily: `${family}, Inter`, fontSize: Math.round(base * s.scale) }
}