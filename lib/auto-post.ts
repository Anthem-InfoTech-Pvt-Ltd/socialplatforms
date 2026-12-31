// lib/auto-post.ts — Server only.
import { readFile } from 'fs/promises'
import path from 'path'
import { createRequire } from 'module'
import { createElement as h } from 'react'
import { ImageResponse } from 'next/og'
import sql from 'mssql'
import nodemailer from 'nodemailer'
import { createClient } from '@supabase/supabase-js'
import {
  COMPANY, OCCASIONS, OCCASION_SCRIPT, SITE_LABEL, buildCaptionContext, type OccasionId, type TemplateId,
} from '@/lib/employee-post/config'

// Google Chat "Anthem Space"
const ACCOUNT_ID = process.env.AUTO_ACCOUNT_ID || '6d36f26b-8192-4980-b95f-e26714ebfb2e'
const BUCKET = process.env.SUPABASE_POST_BUCKET || 'post-media'
const DAY = 86_400_000
const LOGO_ID = 'logo_1'

// Auto posts aur refresh inhi templates mein se banenge
const REFRESH_TEMPLATES: TemplateId[] = [
  'skyfade', 'skyarch', 'bluecard', 'blueframe', 'bluesplit', 'skycircle', 'skycutout', 'skypolaroid',
]

export const admin = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })

export interface Meta {
  employeeId: string
  name: string
  designation: string
  occasion: OccasionId
  years: number
  photoUrl: string
  template?: TemplateId
}

async function employees() {
  const pool = await new sql.ConnectionPool({
    server: process.env.DB_SERVER!,
    database: process.env.DB_DATABASE!,
    user: process.env.DB_USER!,
    password: process.env.DB_PASSWORD!,
    port: Number(process.env.DB_PORT || 1433),
    options: {
      encrypt: process.env.DB_ENCRYPT === 'true',
      trustServerCertificate: process.env.DB_TRUST_CERT === 'true',
    },
  }).connect()

  // Handles datetime columns and varchar (dd/mm/yyyy, yyyy-mm-dd, dd-mm-yyyy)
  const date = (col: string) =>
    `CONVERT(varchar(10), COALESCE(TRY_CONVERT(date, ${col}, 103), TRY_CONVERT(date, ${col}, 23), TRY_CONVERT(date, ${col}, 105)), 23)`

  try {
    const r = await pool.request().input('activeId', sql.Int, Number(process.env.EMPLOYEE_ACTIVE_ID || 1)).query(`
      SELECT EmployeeId, Name, Designation, EmployeePictureUrl,
        ${date('Birthday')} AS birthday,
        ${date('Aniversary')} AS marriage,
        ${date('JoiningDate')} AS joined
      FROM tbl_Employees
      WHERE ActiveId = @activeId AND ISNULL(IsDeleted, 0) = 0
        AND (NULLIF(${date('ReleaseDate')}, '1900-01-01') IS NULL
             OR ${date('ReleaseDate')} > CONVERT(varchar(10), GETDATE(), 23))`)
    return r.recordset
  } finally {
    await pool.close()
  }
}

// Occasions whose post time (10:00 IST) falls within the next 7 days
export async function upcoming() {
  const now = Date.now()
  const at = (y: number, m: number, d: number) => {
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate() // 29 Feb -> 28 Feb
    return Date.UTC(y, m - 1, Math.min(d, last), 4, 30) // 10:00 IST
  }
  const events: (Meta & { key: string; when: Date })[] = []
  const year = new Date(now).getUTCFullYear()

  for (const e of await employees()) {
    const id = String(e.EmployeeId)
    const base = process.env.EMPLOYEE_API_BASE_URL?.replace(/\/+$/, '')
    const pic = String(e.EmployeePictureUrl || '').trim()
    const photoUrl = /^https?:\/\//i.test(pic) ? pic : base ? `${base}/employee/image/${id}` : ''
    const person = { employeeId: id, name: String(e.Name || '').trim(), designation: String(e.Designation || '').trim(), photoUrl }
    const add = (occasion: OccasionId, time: number, years: number, key: string) =>
      events.push({ ...person, occasion, years, key, when: new Date(Math.max(time, now + 30 * 60_000)) })

    const yearly = (occasion: OccasionId, iso: string | null) => {
      if (!iso || iso < '1901') return
      const [y, m, d] = iso.split('-').map(Number)
      for (const target of [year, year + 1]) {
        const time = at(target, m, d)
        const years = target - y
        if (time > now && time <= now + 7 * DAY && (occasion === 'birthday' || years >= 1)) {
          add(occasion, time, years, `${occasion}:${id}:${target}`)
        }
      }
    }
    yearly('birthday', e.birthday)
    yearly('marriage', e.marriage)
    yearly('anniversary', e.joined)

    // Welcome: the day after joining, only once
    if (e.joined && e.joined > '1901') {
      const [y, m, d] = e.joined.split('-').map(Number)
      const time = Date.UTC(y, m - 1, d + 1, 4, 30)
      if (time > now - DAY && time <= now + 7 * DAY) add('welcome', time, 0, `welcome:${id}`)
    }
  }
  return events.sort((a, b) => a.when.getTime() - b.when.getTime())
}

// Scheduled posts mein pehle se lage templates
export async function usedTemplates(excludeId?: string) {
  let query = admin().from('posts').select('id, auto_meta')
    .eq('status', 'scheduled').is('deleted_at', null).not('auto_meta', 'is', null)
  if (excludeId) query = query.neq('id', excludeId)
  const { data } = await query
  return (data ?? []).map((p) => (p.auto_meta as Meta).template)
}

// Sabse kam use hue templates mein se random; current wala repeat nahi hota
export function pickTemplate(current: TemplateId | undefined, used: (TemplateId | undefined)[]) {
  const pool = REFRESH_TEMPLATES.filter((t) => t !== current)
  const count = (t: TemplateId) => used.filter((u) => u === t).length
  const min = Math.min(...pool.map(count))
  const best = pool.filter((t) => count(t) === min)
  return best[Math.floor(Math.random() * best.length)]
}

const getSharp = () => createRequire(path.join(process.cwd(), 'node_modules', 'next', 'package.json'))('sharp')

// Sirf reference: bina photo aur bina asli naam ke template render hota hai
async function templateReference(m: Meta, template: TemplateId, origin: string, auth: Record<string, string>) {
  const res = await fetch(new URL('/api/employee-posts/image', origin), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...auth },
    body: JSON.stringify({
      reference: true, occasionId: m.occasion, template, name: 'Name',
      script: OCCASION_SCRIPT[m.occasion], logoId: LOGO_ID,
    }),
  })
  if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) {
    throw new Error(`Template reference failed (${res.status})`)
  }
  return Buffer.from(await res.arrayBuffer())
}

// AI sirf background design banata hai; employee ki photo AI ko nahi jaati
async function aiBackground(m: Meta, reference: Buffer, extra: string): Promise<Buffer> {
  const small: Buffer = await getSharp()(reference).resize(500, 500, { fit: 'inside' }).png().toBuffer()
  const form = new FormData()
  form.append(
    'prompt',
    `Image 0 is only a style reference. Create a new, original ${OCCASIONS[m.occasion].label} celebration background inspired by its colors, mood and decorations, with your own different composition. Bright, elegant, corporate. Decorations mostly near the edges, calm light space in the left half and the center of the right half. No people, no faces, no text, no letters, no numbers, no logo, no photo frame. ${extra}`
  )
  form.append('width', '1024')
  form.append('height', '1024')
  form.append('input_image_0', new Blob([new Uint8Array(small)], { type: 'image/png' }), 'reference.png')

  const model = '@cf/black-forest-labs/flux-2-klein-4b'
  const ai = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT_ID}/ai/run/${model}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.CF_API_TOKEN}` },
    body: form,
  })
  const data = await ai.json()
  if (!ai.ok || !data.result?.image) throw new Error(data.errors?.[0]?.message || 'Cloudflare image generation failed')
  return Buffer.from(data.result.image, 'base64')
}

const GREETINGS: Partial<Record<OccasionId, string[]>> = {
  birthday: ['Happy', 'Birthday'],
  anniversary: ['Happy Work', 'Anniversary'],
  marriage: ['Happy Marriage', 'Anniversary'],
  welcome: ['Welcome', 'to the Team'],
}

const font = async (name: string, pkg: string, weight: 400 | 700) => {
  const res = await fetch(`https://cdn.jsdelivr.net/fontsource/fonts/${pkg}/latin-${weight}-normal.woff`)
  if (!res.ok) throw new Error(`Font ${name} failed`)
  return { name, weight, style: 'normal' as const, data: await res.arrayBuffer() }
}

// Greeting, naam, description aur site URL code se, taaki spelling galat na ho
async function textLayer(m: Meta) {
  const lines = GREETINGS[m.occasion] ?? ['Congratulations']
  const size = Math.min(112, Math.floor(480 / (Math.max(...lines.map((l) => l.length)) * 0.46)))
  const years = m.years > 0 && m.occasion !== 'birthday' ? `${m.years} Year${m.years > 1 ? 's' : ''}` : ''
  const description = OCCASIONS[m.occasion].defaultSubline
  const box = (style: object, ...children: any[]) => h('div', { style: { display: 'flex', ...style } }, ...children)

  const element = box(
    { position: 'relative', width: '100%', height: '100%', backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,0.94) 0%, rgba(255,255,255,0.75) 40%, rgba(255,255,255,0) 60%)' },
    box(
      { flexDirection: 'column', justifyContent: 'center', width: 540, height: '100%', paddingTop: 100, paddingLeft: 60, color: '#0B2E6F', fontFamily: 'Inter' },
      ...lines.map((l) => box({ fontFamily: 'Dancing Script', fontWeight: 700, fontSize: size, lineHeight: 1.1 }, l)),
      box({ width: 180, height: 7, borderRadius: 7, background: '#F5B61E', marginTop: 20, marginBottom: 28 }),
      box({ fontWeight: 700, fontSize: Math.min(52, Math.floor(470 / (m.name.length * 0.62))) }, m.name),
      years ? box({ fontWeight: 700, fontSize: 34, color: '#1D63D8', marginTop: 10 }, years) : null,
      box({ width: 450, fontSize: 24, lineHeight: 1.45, color: '#334155', marginTop: 22 }, description),
      box({ fontWeight: 700, fontSize: 24, marginTop: 28 }, `Team ${COMPANY}`)
    ),
    // Company site: normal text
    box(
      { position: 'absolute', left: 0, bottom: 28, width: 1080, justifyContent: 'center', color: '#0B2E6F', fontFamily: 'Inter', fontWeight: 700, fontSize: 24, textShadow: '0 0 8px #FFFFFF' },
      SITE_LABEL
    )
  )

  const fonts = await Promise.all([
    font('Inter', 'inter@5.0.8', 400),
    font('Inter', 'inter@5.0.8', 700),
    font('Dancing Script', 'dancing-script@5', 700),
  ])
  return Buffer.from(await new ImageResponse(element, { width: 1080, height: 1080, fonts }).arrayBuffer())
}

// Original photo, sirf crop aur frame. Frame ka shape har baar random
async function photoCard(m: Meta) {
  const sharp = getSharp()
  const res = await fetch(m.photoUrl, { signal: AbortSignal.timeout(10_000) })
  if (!res.ok) throw new Error(`No employee photo (${res.status})`)
  const shapes = [
    { w: 460, h: 640, path: 'M0 230 A230 230 0 0 1 460 230 V640 H0 Z' }, // arch
    { w: 470, h: 470, path: 'M235 0 A235 235 0 1 1 234.9 0 Z' }, // circle
    { w: 460, h: 620, path: 'M40 0 H420 Q460 0 460 40 V580 Q460 620 420 620 H40 Q0 620 0 580 V40 Q0 0 40 0 Z' }, // rounded
  ]
  const s = shapes[Math.floor(Math.random() * shapes.length)]
  const svg = (inner: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s.w}" height="${s.h}">${inner}</svg>`)
  const input: Buffer = await sharp(Buffer.from(await res.arrayBuffer()))
    .rotate()
    .resize(s.w, s.h, { fit: 'cover', position: 'attention' })
    .composite([
      { input: svg(`<path d="${s.path}"/>`), blend: 'dest-in' },
      { input: svg(`<path d="${s.path}" fill="none" stroke="#FFFFFF" stroke-width="16"/>`) },
    ])
    .png().toBuffer()
  return { input, left: 570 + Math.round((460 - s.w) / 2), top: Math.round((1080 - s.h) / 2) }
}

// Template = sirf AI ke liye idea. AI fail ho to plain background (strict mode mein error)
export async function makeImage(
  m: Meta, template: TemplateId, origin: string, auth: Record<string, string>, extra = '', strict = false
): Promise<Buffer> {
  const sharp = getSharp()
  const [card, text, logo] = await Promise.all([
    photoCard(m),
    textLayer(m),
    // trim(): logo ke aas-paas ki khaali jagah hatata hai, isliye bada dikhta hai
    readFile(path.join(process.cwd(), 'public', 'image', 'temp', 'logo', `${LOGO_ID}.png`))
      .then((b) => sharp(b).trim().resize({ width: 420, height: 190, fit: 'inside' }).png().toBuffer()),
  ])

  let background: Buffer
  try {
    const ai = await aiBackground(m, await templateReference(m, template, origin, auth), extra)
    background = await sharp(ai).resize(1080, 1080).png().toBuffer()
  } catch (err) {
    if (strict) throw err
    console.warn('AI failed, using plain background:', err instanceof Error ? err.message : err)
    background = await sharp({ create: { width: 1080, height: 1080, channels: 3, background: '#D6EEFF' } }).png().toBuffer()
  }

  return sharp(background)
    .composite([{ input: text }, card, { input: logo, top: 30, left: 50 }])
    .png()
    .toBuffer()
}

export async function uploadImage(userId: string, data: Buffer, type = 'image/png') {
  const db = admin()
  const file = `${userId}/auto-${crypto.randomUUID()}.${type === 'image/png' ? 'png' : 'jpg'}`
  const { error } = await db.storage.from(BUCKET).upload(file, data, { contentType: type })
  if (error) throw new Error(error.message)
  return db.storage.from(BUCKET).getPublicUrl(file).data.publicUrl
}

// Ready-made captions (free). Picks a random one; designation nahi jata
export async function makeCaption(m: Meta) {
  const years = m.years && m.occasion !== 'birthday' ? `${m.years} year${m.years > 1 ? 's' : ''}` : ''
  const list = OCCASIONS[m.occasion].captions
  return list[Math.floor(Math.random() * list.length)](buildCaptionContext(m.name, '', years))
}

async function notify(m: Meta, when: Date, imageUrl: string, origin: string) {
  const port = Number(process.env.SMTP_PORT ?? 465)
  const mail = nodemailer.createTransport({
    host: process.env.SMTP_HOST, port, secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  })

  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const label = OCCASIONS[m.occasion].label
  const date = when.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'full', timeStyle: 'short' })
  const link = `${(process.env.APP_URL || origin).replace(/\/+$/, '')}/compose`

  const row = (key: string, value: string) => `
    <tr>
      <td style="padding:12px 0;border-bottom:1px solid #e2e8f0;color:#64748b;width:180px">${key}</td>
      <td style="padding:12px 0;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:600">${esc(value)}</td>
    </tr>`

  const html = `
  <div style="margin:0;padding:0;width:100%;background:#ffffff;font-family:Arial,Helvetica,sans-serif">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;background:#ffffff">
      <tr>
        <td style="background:#0b3a75;padding:28px 32px;color:#ffffff">
          <div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#9dd1ff">${esc(COMPANY)}</div>
          <div style="font-size:24px;font-weight:700;margin-top:6px">A new post has been scheduled</div>
        </td>
      </tr>
      <tr>
        <td style="padding:28px 32px;font-size:15px;line-height:1.6;color:#334155">
          <p style="margin:0 0 16px">Hello,</p>
          <p style="margin:0 0 20px">A ${esc(label.toLowerCase())} post has been created automatically. Please review it before it is published.</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;font-size:15px;margin-bottom:24px">
            ${row('Employee', m.name)}
            ${row('Occasion', label)}
            ${row('Scheduled for', `${date} (IST)`)}
          </table>
          <img src="${esc(imageUrl)}" width="600" alt="Post preview" style="display:block;width:100%;max-width:600px;height:auto;margin:0 auto;border:1px solid #e2e8f0;border-radius:8px" />
          <div style="text-align:center;margin:28px 0 20px">
            <a href="${esc(link)}" style="display:inline-block;background:#1673c8;color:#ffffff;text-decoration:none;font-weight:700;padding:13px 32px;border-radius:8px">Review &amp; Customize</a>
          </div>
          <p style="margin:0;font-size:13px;color:#64748b;text-align:center">Please check the name spelling, photo and caption. If no changes are needed, the post will be published at the scheduled time.</p>
        </td>
      </tr>
      <tr>
        <td style="background:#f8fafc;padding:18px 32px;text-align:center;font-size:12px;color:#94a3b8">
          This is an automated email from the ${esc(COMPANY)} social media dashboard.
        </td>
      </tr>
    </table>
  </div>`

  await mail.sendMail({
    from: process.env.SMTP_FROM ?? process.env.SMTP_USER,
    to: 'nandani@antheminfotech.com, diljeet@antheminfotech.com',
    subject: `Review required: ${label} post for ${m.name}`,
    text: `Hello,\n\nA ${label.toLowerCase()} post for ${m.name} is scheduled for ${date} (IST).\n\nPreview: ${imageUrl}\nReview and customize: ${link}`,
    html,
  })
}

export async function runAutoPosts(origin: string) {
  const db = admin()
  const started = Date.now()
  const { data: account, error } = await db.from('social_accounts').select('id, user_id, platform').eq('id', ACCOUNT_ID).single()
  if (error || !account) throw new Error('Auto-post account not found')

  // Clear claims left behind by a run that timed out
  await db.from('posts').delete().eq('auto_meta->>state', 'generating')
    .lt('scheduled_at', new Date(started + 8 * DAY).toISOString())
    .lt('auto_meta->>startedAt', new Date(started - 15 * 60_000).toISOString())

  const auth = { authorization: `Bearer ${process.env.CRON_SECRET || process.env.OTP_SECRET}` }
  const used = await usedTemplates()

  const results: { key: string; ok: boolean; error?: string }[] = []
  for (const { key, when, ...meta } of await upcoming()) {
    if (Date.now() - started > 150_000) break // the rest go in the next run

    // Claim first: the unique index on auto_key blocks duplicates
    const { data: row, error: claimError } = await db.from('posts').insert({
      user_id: account.user_id, content: '', status: 'draft', platforms: [account.platform],
      account_ids: [account.id], scheduled_at: when.toISOString(), auto_key: key,
      auto_meta: { ...meta, state: 'generating', startedAt: new Date().toISOString() },
    }).select('id').single()
    if (claimError) {
      if (claimError.code !== '23505') results.push({ key, ok: false, error: claimError.message })
      continue
    }

    try {
      const template = pickTemplate(undefined, used)
      const url = await uploadImage(account.user_id, await makeImage(meta, template, origin, auth))
      const { error: saveError } = await db.from('posts').update({
        content: await makeCaption(meta), media_urls: [url], status: 'scheduled', auto_meta: { ...meta, template },
      }).eq('id', row.id)
      if (saveError) throw new Error(saveError.message)
      used.push(template)
      await notify(meta, when, url, origin).catch((e) => console.error('Mail failed:', e))
      results.push({ key, ok: true })
    } catch (err) {
      await db.from('posts').delete().eq('id', row.id) // retry next run
      results.push({ key, ok: false, error: err instanceof Error ? err.message : String(err) })
    }
  }
  return results
}