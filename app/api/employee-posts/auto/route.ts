import { createServerSupabaseClient } from '@/lib/supabase/server'
import { admin, makeCaption, makeImage, runAutoPosts, upcoming, uploadImage, type Meta } from '@/lib/auto-post'
import { OCCASIONS, OCCASION_SCRIPT } from '@/lib/employee-post/config'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

const fail = (error: string, status = 400) => Response.json({ success: false, error }, { status })
const currentUser = async () => (await (await createServerSupabaseClient()).auth.getUser()).data.user

export async function GET(request: Request) {
  const url = new URL(request.url)
  const secret = process.env.CRON_SECRET || process.env.OTP_SECRET
  try {
    // Cron: generate and schedule. ?dry=1 only shows what would be generated.
    if (secret && request.headers.get('authorization') === `Bearer ${secret}`) {
      if (url.searchParams.has('dry')) {
        const events = (await upcoming()).map((e) => ({ key: e.key, name: e.name, when: e.when }))
        return Response.json({ success: true, events })
      }
      return Response.json({ success: true, results: await runAutoPosts(url.origin) })
    }
    const user = await currentUser()
    if (!user) return fail('Unauthorized', 401)
    const { data, error } = await admin().from('posts')
      .select('id, content, media_urls, scheduled_at, auto_meta')
      .eq('user_id', user.id).eq('status', 'scheduled').is('claimed_at', null).is('deleted_at', null)
      .not('auto_key', 'is', null).order('scheduled_at')
    if (error) return fail(error.message, 500)
    return Response.json({ success: true, posts: data })
  } catch (err) {
    console.error('Auto posts failed:', err)
    return fail(err instanceof Error ? err.message : 'Failed', 500)
  }
}

export async function POST(request: Request) {
  const user = await currentUser()
  if (!user) return fail('Unauthorized', 401)
  const { id, action, content, scheduledAt, templateId, instructions } = await request.json()
  const db = admin()
  const { data: post } = await db.from('posts').select('*')
    .eq('id', id).eq('user_id', user.id).eq('status', 'scheduled').is('claimed_at', null).single()
  if (!post?.auto_meta) return fail('Post not found or already publishing', 404)
  const m = post.auto_meta as Meta

  try {
    let change: Record<string, unknown>
    if (action === 'save') {
      const when = new Date(scheduledAt)
      if (!String(content).trim() || !(when.getTime() > Date.now() + 60_000)) return fail('Add a caption and a future time')
      change = { content, scheduled_at: when.toISOString() }
    } else if (action === 'cancel') {
      change = { status: 'draft', deleted_at: new Date().toISOString() } // auto_key stays, so it is not recreated
    } else if (action === 'caption') {
      change = { content: await makeCaption(m) }
    } else if (action === 'image') {
      change = { media_urls: [await uploadImage(user.id, await makeImage(m, String(instructions || '').slice(0, 300)))] }
    } else if (action === 'template') {
      // Reuse the existing template renderer with this user's session
      const o = OCCASIONS[m.occasion]
      const res = await fetch(new URL('/api/employee-posts/image', request.url), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', cookie: request.headers.get('cookie') || '' },
        body: JSON.stringify({
          occasionId: m.occasion, template: templateId, employeeId: m.employeeId, name: m.name,
          designation: m.designation, headline: o.defaultHeadline, subline: o.defaultSubline,
          script: OCCASION_SCRIPT[m.occasion], logoId: 'logo_2',
          badge: o.needsBadge && m.years ? `${m.years} Year${m.years > 1 ? 's' : ''}` : '',
        }),
      })
      if (!res.ok) return fail('Template image failed', 500)
      change = { media_urls: [await uploadImage(user.id, Buffer.from(await res.arrayBuffer()), 'image/png')] }
    } else return fail('Unknown action')

    const { data: saved, error } = await db.from('posts').update(change).eq('id', id).is('claimed_at', null).select('id')
    if (error || !saved?.length) return fail(error?.message || 'Post is already publishing', 409)
    return Response.json({ success: true })
  } catch (err) {
    console.error('Auto post update failed:', err)
    return fail(err instanceof Error ? err.message : 'Failed', 500)
  }
}