// app/api/employee-posts/image/route.tsx
import { ImageResponse } from 'next/og'
import { readFile } from 'fs/promises'
import path from 'path'
import { createRequire } from 'module'
import { requireUser } from '@/lib/require-user'
import sql from 'mssql'
import {
  BG_THEMES, COMPANY, CONTACT_EMAIL, DECOR_LIST, FORMATS, LAYOUT_LIST, OCCASIONS, OCCASION_SCRIPT,
  SITE_LABEL, TEMPLATE_LIST, LOGO_OPTIONS,
  DEFAULT_BG_ID, DEFAULT_DECOR, DEFAULT_LAYOUT, DEFAULT_TEMPLATE,
  customPalette, defaultLogoFor, isHex,
  type DecorId, type FormatId, type LayoutId, type LogoId, type OccasionId, type Palette, type TemplateId,
} from '@/lib/employee-post/config'
import { FONT_BY_ID, TEXT_KEYS, sanitizeStyles } from '@/lib/employee-post/fonts'
import { renderCard, type CardImage } from '@/lib/employee-post/render'

export const runtime = 'nodejs'

const IS_PROD = process.env.NODE_ENV === 'production'

/* ---------- sharp ----------
 * IMPORTANT: Next's ImageResponse (next/og) uses sharp internally. If this file imports a
 * *different* copy of sharp (your own node_modules/sharp), two libvips builds get loaded into
 * one process and next/og crashes with:
 *   "colourspace: parameter space not set" / "VipsInterpretation" GLib-GObject-CRITICAL
 * So we load sharp the same way Next does (resolved from the `next` package folder), which
 * gives us the exact same copy and avoids the clash.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let sharpLib: any = null
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getSharp(): any {
  if (sharpLib) return sharpLib
  const nextRequire = createRequire(path.join(process.cwd(), 'node_modules', 'next', 'package.json'))
  sharpLib = nextRequire('sharp')
  return sharpLib
}

/* ---------- Fonts (loaded on demand, cached per font, tolerant to CDN failure) ---------- */

type FontEntry = { name: string; data: ArrayBuffer; weight: 400 | 700; style: 'normal' }
const fontCache = new Map<string, FontEntry[]>()

async function loadFont(id: string): Promise<FontEntry[]> {
  const def = FONT_BY_ID[id]
  if (!def) return []
  const hit = fontCache.get(id)
  if (hit) return hit

  const results = await Promise.allSettled(
    def.weights.map(async (weight): Promise<FontEntry> => {
      const url = `https://cdn.jsdelivr.net/fontsource/fonts/${def.pkg}/latin-${weight}-normal.woff`
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) })
      if (!res.ok) throw new Error(`font ${def.label} ${weight} failed`)
      return { name: def.label, data: await res.arrayBuffer(), weight, style: 'normal' }
    })
  )
  const entries = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
  if (entries.length === def.weights.length) fontCache.set(id, entries)
  else console.warn(`Font ${def.label}: loaded ${entries.length}/${def.weights.length}`)
  return entries
}

async function loadFonts(ids: string[]): Promise<FontEntry[]> {
  return (await Promise.all(ids.map(loadFont))).flat()
}

/* ---------- Images ---------- */

// satori supports only PNG and JPEG.
function toDataUri(buf: Buffer): string | null {
  if (buf[0] === 0x89 && buf[1] === 0x50) return `data:image/png;base64,${buf.toString('base64')}`
  if (buf[0] === 0xff && buf[1] === 0xd8) return `data:image/jpeg;base64,${buf.toString('base64')}`
  return null
}

// Any format (webp/avif/png/jpg, transparent or not) -> square JPEG that satori can draw.
async function normalizePhoto(buf: Buffer): Promise<string | null> {
  try {
    const sharp = getSharp()
    const out = await sharp(buf)
      .rotate()
      .resize(900, 900, { fit: 'cover', position: 'attention' })
      .flatten({ background: '#E2E8F0' })
      .jpeg({ quality: 90 })
      .toBuffer()
    return `data:image/jpeg;base64,${out.toString('base64')}`
  } catch (err) {
    console.warn('[photo] normalize failed:', err)
    return toDataUri(buf)
  }
}

// Balloon / decoration images: any format -> PNG (keeps transparency), width capped.
async function toPngImage(buf: Buffer, maxW = 700): Promise<CardImage | null> {
  try {
    const sharp = getSharp()
    const { data, info } = await sharp(buf)
      .resize({ width: 700, withoutEnlargement: true })
      .png()
      .toBuffer({ resolveWithObject: true })
    return { uri: `data:image/png;base64,${data.toString('base64')}`, ratio: info.width / info.height }
  } catch (err) {
    console.warn('[balloon] convert failed:', err)
    return null
  }
}

const decorCache = new Map<string, CardImage | null>()

// public/image/temp/<dir>/<base>.<ext>, first existing extension wins.
async function loadDecor(dir: string, base: string, exts: string[], maxW = 700): Promise<CardImage | null> {
  const key = `${dir}/${base}`
  if (decorCache.has(key)) return decorCache.get(key)!
  let result: CardImage | null = null
  for (const ext of exts) {
    try {
      const buf = await readFile(path.join(process.cwd(), 'public', 'image', 'temp', dir, `${base}.${ext}`))
      result = await toPngImage(buf)
      if (result) break
    } catch {
      // file not there, try next extension
    }
  }
  if (!result) console.warn(`[decor] public/image/temp/${dir}/${base}.(${exts.join('|')}) not found, using fallback`)
  if (IS_PROD) decorCache.set(key, result) // in dev, re-read so you can swap images without restarting
  return result
}

const bgCache = new Map<string, string | null>()

// public/image/temp/bg/<base>.(png|jpg|webp) -> JPEG exactly the size of the canvas.
// extendBottom: in portrait the square image stays at the top and the bottom part is filled by
// mirroring it (so balloons are not cropped).
async function loadBg(w: number, h: number, base = 'bg-1', flat = '#FCF4EA', extendBottom = false): Promise<string | null> {
  const key = `${base}:${w}x${h}:${extendBottom ? 'ext' : 'cover'}`
  if (bgCache.has(key)) return bgCache.get(key)!
  let result: string | null = null
  for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    try {
      const buf = await readFile(path.join(process.cwd(), 'public', 'image', 'temp', 'bg', `${base}.${ext}`))
      const sharp = getSharp()
      let pipeline
      if (extendBottom && h > w) {
        const square = await sharp(buf).resize(w, w, { fit: 'cover' }).toBuffer()
        pipeline = sharp(square).extend({ bottom: h - w, extendWith: 'mirror' })
      } else {
        pipeline = sharp(buf).resize(w, h, { fit: 'cover', position: 'centre' })
      }
      const out = await pipeline.flatten({ background: flat }).jpeg({ quality: 90 }).toBuffer()
      result = `data:image/jpeg;base64,${out.toString('base64')}`
      break
    } catch {
      // file not there or unreadable, try next extension
    }
  }
  if (!result) console.warn(`[bg] public/image/temp/bg/${base}.(png|jpg|webp) not found, using gradient`)
  if (IS_PROD) bgCache.set(key, result)
  return result
}

// Logos live in public/image/. Any format is converted to PNG (keeps transparency)
// and the ratio is read from the real size.
const logoCache = new Map<string, { uri: string | null; ratio: number }>()

async function loadLogo(file: string) {
  const hit = logoCache.get(file)
  if (hit) return hit

  let result: { uri: string | null; ratio: number } = { uri: null, ratio: 3 }
  try {
    const buf = await readFile(path.join(process.cwd(), 'public', 'image', file))
    const { data, info } = await getSharp()(buf).png().toBuffer({ resolveWithObject: true })
    result = { uri: `data:image/png;base64,${data.toString('base64')}`, ratio: info.width / info.height }
  } catch (err) {
    console.warn(`Logo ${file} load failed, using text fallback:`, err)
  }

  if (IS_PROD) logoCache.set(file, result) // in dev, re-read so you can swap the logo without restarting
  return result
}

// Small TTL cache: live preview regenerates often, so avoid re-querying DB / Cloudinary each time.
const PHOTO_TTL = 10 * 60 * 1000
const photoCache = new Map<string, { uri: string; t: number }>()

function cacheGet(key: string) {
  const hit = photoCache.get(key)
  if (!hit) return null
  if (Date.now() - hit.t > PHOTO_TTL) {
    photoCache.delete(key)
    return null
  }
  return hit.uri
}

function cacheSet(key: string, uri: string) {
  photoCache.set(key, { uri, t: Date.now() })
  if (photoCache.size > 30) photoCache.delete(photoCache.keys().next().value!)
}

// Cloudinary: ask for a face-centred square crop.
function cloudinaryJpg(url: string): string {
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) return url
  return url
    .replace('/image/upload/', '/image/upload/c_fill,g_face,w_900,h_900,f_jpg,q_90/')
    .replace(/\.(webp|avif)(\?.*)?$/i, '.jpg')
}

async function photoFromUrl(url: string): Promise<string | null> {
  if (!/^https?:\/\//i.test(url)) return null
  try {
    const res = await fetch(cloudinaryJpg(url), { signal: AbortSignal.timeout(8000) })
    if (!res.ok) {
      console.warn('[photo] fetch failed:', res.status)
      return null
    }
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length > 8 * 1024 * 1024) return null
    return normalizePhoto(buf)
  } catch (err) {
    console.warn('[photo] fetch error:', err)
    return null
  }
}

/* ---------- Employee photo lookup (DB) ---------- */

let poolPromise: Promise<sql.ConnectionPool> | null = null

function getPool() {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool({
      server: process.env.DB_SERVER!,
      database: process.env.DB_DATABASE!,
      user: process.env.DB_USER!,
      password: process.env.DB_PASSWORD!,
      port: Number(process.env.DB_PORT || 1433),
      options: {
        encrypt: process.env.DB_ENCRYPT === 'true',
        trustServerCertificate: process.env.DB_TRUST_CERT === 'true',
      },
      pool: { max: 5, idleTimeoutMillis: 30_000 },
      connectionTimeout: 10_000,
      requestTimeout: 15_000,
    })
      .connect()
      .catch((err) => {
        poolPromise = null
        throw err
      })
  }
  return poolPromise
}

const ACTIVE_ID = Number(process.env.EMPLOYEE_ACTIVE_ID || 1)

function resolvePhoto(employeeId: number | string, pictureUrl: string | null): string | null {
  if (pictureUrl && /^https?:\/\//i.test(pictureUrl.trim())) return pictureUrl.trim()
  const base = process.env.EMPLOYEE_API_BASE_URL
  return base ? `${base.replace(/\/+$/, '')}/employee/image/${employeeId}` : null
}

// Only the photo columns are selected.
async function getEmployeePhotoUrl(id: string): Promise<string | null> {
  const pool = await getPool()
  const result = await pool
    .request()
    .input('activeId', sql.Int, ACTIVE_ID)
    .input('id', sql.VarChar(50), id)
    .query(`
      SELECT TOP (1) e.EmployeeId, e.EmployeePictureUrl
      FROM tbl_Employees e
      WHERE e.ActiveId = @activeId
        AND ISNULL(e.IsDeleted, 0) = 0
        AND CAST(e.EmployeeId AS VARCHAR(50)) = @id
    `)
  const row = result.recordset[0]
  return row ? resolvePhoto(row.EmployeeId, row.EmployeePictureUrl) : null
}

async function photoForEmployee(employeeId: string): Promise<string | null> {
  const key = `emp:${employeeId}`
  const hit = cacheGet(key)
  if (hit) return hit
  try {
        const photoUrl = await getEmployeePhotoUrl(employeeId)
    if (!photoUrl) return null
    const uri = await photoFromUrl(photoUrl)
    if (uri) cacheSet(key, uri)
    return uri
  } catch (err) {
    console.warn('Employee photo lookup failed:', err)
    return null
  }
}

async function photoFromDataUri(dataUri: string): Promise<string | null> {
  const m = dataUri.match(/^data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$/)
  if (!m) return null
  const buf = Buffer.from(m[2], 'base64')
  if (buf.length > 6 * 1024 * 1024) return null
  return normalizePhoto(buf)
}

// Transparent cutout (sirf 'skycircle' template ke liye)
async function cutoutForEmployee(employeeId: string): Promise<string | null> {
  const key = `cut:${employeeId}`
  const hit = cacheGet(key)
  if (hit) return hit
  try {
    const source = await getEmployeePhotoUrl(employeeId)
    if (!source?.includes('res.cloudinary.com') || !source.includes('/image/upload/')) return null
    const url = source
      .replace('/image/upload/', '/image/upload/e_background_removal/c_limit,w_1200,h_1500/f_png/')
      .replace(/\.(webp|avif|jpe?g)(\?.*)?$/i, '.png')

    // Pehli baar Cloudinary 423 deta hai jab tak processing poori na ho
    for (let attempt = 0; attempt < 8; attempt++) {
      const res = await fetch(url, { signal: AbortSignal.timeout(15_000) })
      if (res.status === 423) {
        await new Promise((r) => setTimeout(r, 3000))
        continue
      }
      if (!res.ok) {
        console.warn('[cutout] failed:', res.status, res.headers.get('x-cld-error'))
        return null
      }
      const sharp = getSharp()
      const trimmed = await sharp(Buffer.from(await res.arrayBuffer())).trim().toBuffer()
      const png = await sharp(trimmed)
        .resize(700, 900, { fit: 'contain', position: 'bottom', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer()
      const uri = `data:image/png;base64,${png.toString('base64')}`
      cacheSet(key, uri)
      return uri
    }
  } catch (err) {
    console.warn('[cutout] error:', err)
  }
  return null
}

/* ---------- Input helpers ---------- */

// eslint-disable-next-line no-control-regex
const clean = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max)

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

function clampNum(v: unknown, min: number, max: number, fallback: number) {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}

/* ---------- Handler ---------- */

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET || process.env.OTP_SECRET
  const isCron = !!secret && request.headers.get('authorization') === `Bearer ${secret}`

  if (!isCron && !(await requireUser())) {
    return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  let body: any
  try {
    body = await request.json()
  } catch {
    return Response.json({ success: false, error: 'Invalid request body' }, { status: 400 })
  }

  const occasion = OCCASIONS[String(body.occasionId || '') as OccasionId]
  if (!occasion) return Response.json({ success: false, error: 'Invalid occasion' }, { status: 400 })

  const name = clean(body.name, 60)
  if (!name) return Response.json({ success: false, error: 'Employee name is required' }, { status: 400 })

  const format = FORMATS[pick<FormatId>(body.format, ['square', 'portrait'], 'square')]
   // const templateId = pick<TemplateId>(body.template, TEMPLATE_LIST.map((t) => t.id), 'classic')
  const templateId = pick<TemplateId>(body.template, TEMPLATE_LIST.map((t) => t.id), DEFAULT_TEMPLATE)
  // Layout / decor / background never follow the occasion; they use fixed defaults.
  const layout = pick<LayoutId>(body.layout, LAYOUT_LIST.map((l) => l.id), DEFAULT_LAYOUT)
  const decor = pick<DecorId>(body.decor, DECOR_LIST.map((d) => d.id), DEFAULT_DECOR)
  const palette: Palette = isHex(body.bgColor)
    ? customPalette(body.bgColor)
    : BG_THEMES[String(body.bgId || '')] ?? BG_THEMES[DEFAULT_BG_ID]

  const styles = sanitizeStyles(body.styles)
  const logoScale = clampNum(body.logoScale, 0.6, 1.8, 1)
  const script = clean(body.script, 30) || OCCASION_SCRIPT[occasion.id]

  // Photo priority: uploaded photo > employee's profile image from the DB.
  let photo: string | null = null
  if (typeof body.photoDataUri === 'string' && body.photoDataUri) photo = await photoFromDataUri(body.photoDataUri)
   if (!photo && body.employeeId) {
    const id = String(body.employeeId)
        if (templateId === 'skycutout') photo = await cutoutForEmployee(id)
    if (!photo) photo = await photoForEmployee(id)
  }

  if (isCron && !photo && !body.reference) {
    return Response.json({ success: false, error: 'Employee photo not found' }, { status: 422 })
  }

  // Every template uses the selected logo. The old logo files are only a fallback if the new one is missing.
  const logoId = pick<LogoId>(body.logoId, LOGO_OPTIONS, defaultLogoFor(templateId))
  let logo = await loadLogo(`temp/logo/${logoId}.png`)
  if (!logo.uri) logo = await loadLogo(templateId === 'cream' ? 'logo.webp' : 'logo.png')

  const [balloonTr, balloonBl, cakeImg] =
    templateId === 'cream'
      ? await Promise.all([
          loadDecor('balloon', '1', ['png', 'webp', 'jpg']),
          loadDecor('balloon', '2', ['webp', 'png', 'jpg']),
          loadDecor('cake', '2', ['png', 'webp', 'jpg']),
        ])
      : templateId === 'ribbon'
        ? await Promise.all([
            loadDecor('balloon', '9', ['png']),
            loadDecor('balloon', '10', ['png']),
            Promise.resolve(null),
          ])
        : [null, null, null]

  const bgImg =
    templateId === 'cream'
      ? await loadBg(format.w, format.h)
      : templateId === 'navy'
        ? await loadBg(format.w, format.h, 'bg-2', '#0A1840', true)
        : templateId === 'lantern'
          ? await loadBg(format.w, Math.round(format.w * 1063 / 736), 'bg-5', '#0A1238')
          : templateId === 'bauble'
            ? await loadBg(format.w, Math.round(format.w * 1069 / 1200), 'bg-6', '#0B1027') // yahan image ka naam
            : templateId === 'ribbon'
              ? (await loadDecor('bg', '1', ['png'], 1080))?.uri ?? null
              : null

  try {
    const element = renderCard({
      name,
      designation: clean(body.designation, 60),
      headline: clean(body.headline, 40) || occasion.defaultHeadline,
      subline: clean(body.subline, 200),
      badge: occasion.needsBadge ? clean(body.badge, 20) : '',
      photo,
      logo: logo.uri,
      logoRatio: logo.ratio,
      logoScale,
      company: COMPANY,
      w: format.w,
      h: format.h,
      palette,
      layout,
      decor,
      template: templateId,
      script,
      label: occasion.label,
      tagline: occasion.tagline,
      site: SITE_LABEL,
      email: CONTACT_EMAIL,
      styles,
      balloons: { tr: balloonTr, bl: balloonBl },
      cake: cakeImg,
      bg: bgImg,
    })

    // Only load the fonts this card actually uses.
    const fontIds = new Set<string>(['inter'])
    if (templateId !== 'classic') fontIds.add('dancing')
      if (templateId.startsWith('sky')) fontIds.add('playfair').add('greatvibes')
    for (const k of TEXT_KEYS) if (styles[k].font) fontIds.add(styles[k].font!)
    const fonts = await loadFonts([...fontIds])

    const png = await new ImageResponse(element, { width: format.w, height: format.h, fonts }).arrayBuffer()
    return new Response(png, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' } })
  } catch (err) {
    console.error('Employee image generation failed:', err instanceof Error ? err.stack : err)
    return Response.json({ success: false, error: 'Image generation failed' }, { status: 500 })
  }
}