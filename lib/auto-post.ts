// lib/auto-post.ts — Server only.
import { readFile } from 'fs/promises'
import path from 'path'
import { createRequire } from 'module'
import sql from 'mssql'
import nodemailer from 'nodemailer'
import { createClient } from '@supabase/supabase-js'
import { COMPANY, OCCASIONS, buildCaptionContext, type OccasionId } from '@/lib/employee-post/config'

// Google Chat "Anthem Space"
const ACCOUNT_ID = process.env.AUTO_ACCOUNT_ID || '6d36f26b-8192-4980-b95f-e26714ebfb2e'
const BUCKET = process.env.SUPABASE_POST_BUCKET || 'post-media'
const DAY = 86_400_000

export const admin = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })

export interface Meta {
  employeeId: string
  name: string
  designation: string
  occasion: OccasionId
  years: number
  photoUrl: string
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

  // Handles datetime columns and varchar (yyyy-mm-dd, dd/mm/yyyy, dd-mm-yyyy)
  const date = (col: string) =>
    `CONVERT(varchar(10), COALESCE(TRY_CONVERT(date, ${col}, 23), TRY_CONVERT(date, ${col}, 103), TRY_CONVERT(date, ${col}, 105)), 23)`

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

// Cloudflare Workers AI (free tier). Reference image must be smaller than 512px.
export async function makeImage(m: Meta, extra = '') {
  const sharp = createRequire(path.join(process.cwd(), 'node_modules', 'next', 'package.json'))('sharp')
  const res = await fetch(m.photoUrl, { signal: AbortSignal.timeout(10_000) })
  if (!res.ok) throw new Error(`No employee photo (${res.status})`) // never let AI invent a face
  const photo: Buffer = await sharp(Buffer.from(await res.arrayBuffer()))
    .rotate().resize(500, 500, { fit: 'inside' }).png().toBuffer()

  const label = OCCASIONS[m.occasion].label
  const years = m.years > 0 && m.occasion !== 'birthday' ? ` Mention ${m.years} year(s).` : ''

  const form = new FormData()
  form.append(
    'prompt',
    `Create a professional ${label}-wishing image for "${m.name}".${years} Use a light and clear background. This message comes from our company ${COMPANY}. Use the person in image 0 and keep the face unchanged. Spell the name exactly. Keep the top-left area completely empty and do not draw any logo. ${extra}`
  )
  form.append('width', '1024')
  form.append('height', '1024')
  form.append('input_image_0', new Blob([new Uint8Array(photo)], { type: 'image/png' }), 'employee.png')

  const ai = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`,
    { method: 'POST', headers: { Authorization: `Bearer ${process.env.CF_API_TOKEN}` }, body: form }
  )
  const data = await ai.json()
  if (!ai.ok || !data.result?.image) throw new Error(data.errors?.[0]?.message || 'Cloudflare image generation failed')

  // The real logo is pasted on top, so the AI can't distort it
  const logo = await sharp(await readFile(path.join(process.cwd(), 'public', 'image', 'temp', 'logo', 'logo_2.png')))
    .resize({ width: 280, height: 120, fit: 'inside' }).png().toBuffer()
  return sharp(Buffer.from(data.result.image, 'base64'))
    .composite([{ input: logo, top: 36, left: 36 }])
    .jpeg({ quality: 92 })
    .toBuffer() as Promise<Buffer>
}

export async function uploadImage(userId: string, data: Buffer, type = 'image/jpeg') {
  const db = admin()
  const file = `${userId}/auto-${crypto.randomUUID()}.${type === 'image/png' ? 'png' : 'jpg'}`
  const { error } = await db.storage.from(BUCKET).upload(file, data, { contentType: type })
  if (error) throw new Error(error.message)
  return db.storage.from(BUCKET).getPublicUrl(file).data.publicUrl
}

// Ready-made captions (free). Picks a random one, so "rewrite" can give a different text.
export async function makeCaption(m: Meta) {
  const years = m.years && m.occasion !== 'birthday' ? `${m.years} year${m.years > 1 ? 's' : ''}` : ''
  const list = OCCASIONS[m.occasion].captions
  return list[Math.floor(Math.random() * list.length)](buildCaptionContext(m.name, m.designation, years))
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
            ${m.designation ? row('Designation', m.designation) : ''}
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
      const url = await uploadImage(account.user_id, await makeImage(meta))
      const { error: saveError } = await db.from('posts').update({
        content: await makeCaption(meta), media_urls: [url], status: 'scheduled', auto_meta: meta,
      }).eq('id', row.id)
      if (saveError) throw new Error(saveError.message)
      await notify(meta, when, url, origin).catch((e) => console.error('Mail failed:', e))
      results.push({ key, ok: true })
    } catch (err) {
      await db.from('posts').delete().eq('id', row.id) // retry next run
      results.push({ key, ok: false, error: err instanceof Error ? err.message : String(err) })
    }
  }
  return results
}