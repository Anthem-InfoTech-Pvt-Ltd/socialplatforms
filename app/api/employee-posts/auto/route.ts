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
    const db = admin()
    const [posts, accounts] = await Promise.all([
      db.from('posts')
        .select('id, content, media_urls, scheduled_at, platforms, account_ids, platform_overrides, auto_meta')
        .eq('user_id', user.id).eq('status', 'scheduled').is('claimed_at', null).is('deleted_at', null)
        .order('scheduled_at'),
      db.from('social_accounts').select('id, platform, account_name')
        .eq('user_id', user.id).eq('is_connected', true).order('platform'),
    ])
    const error = posts.error || accounts.error
    if (error) return fail(error.message, 500)
    return Response.json({ success: true, posts: posts.data, accounts: accounts.data })
  } catch (err) {
    console.error('Scheduled posts failed:', err)
    return fail(err instanceof Error ? err.message : 'Failed', 500)
  }
}

export async function POST(request: Request) {
  const user = await currentUser()
  if (!user) return fail('Unauthorized', 401)
  const { id, action, content, scheduledAt, templateId, instructions, imageUrl, accountIds, platformOverrides } =
    await request.json()
  const db = admin()
  const { data: post } = await db.from('posts').select('*')
    .eq('id', id).eq('user_id', user.id).eq('status', 'scheduled').is('claimed_at', null).is('deleted_at', null).single()
  if (!post) return fail('Post not found or already publishing', 404)
  const m = post.auto_meta as Meta | null

  try {
    let change: Record<string, unknown>
    if (action === 'save') {
      const when = new Date(scheduledAt)
      if (!String(content).trim() || !(when.getTime() > Date.now() + 60_000)) return fail('Add a caption and a future time')
      if (!Array.isArray(accountIds) || !accountIds.length) return fail('Select at least one account')
      // Only this user's connected accounts; platforms come from them
      const { data: accounts } = await db.from('social_accounts').select('id, platform')
        .eq('user_id', user.id).eq('is_connected', true).in('id', accountIds)
      if (!accounts?.length) return fail('Selected accounts are not connected')
      const platforms = Array.from(new Set(accounts.map((a) => a.platform)))
      change = {
        content,
        scheduled_at: when.toISOString(),
        account_ids: accounts.map((a) => a.id),
        platforms,
        // Keep custom captions only for selected platforms
        platform_overrides: Object.fromEntries(
          Object.entries(platformOverrides ?? post.platform_overrides ?? {}).filter(([p]) => platforms.includes(p))
        ),
      }
    } else if (action === 'upload') {
      if (!/^https:\/\//.test(String(imageUrl))) return fail('Invalid image')
      change = { media_urls: [imageUrl, ...(post.media_urls ?? []).slice(1)] }
    } else if (action === 'cancel') {
      // Auto post is hidden (auto_key stays, so it is not recreated). Manual post goes back to drafts.
      change = m ? { status: 'draft', deleted_at: new Date().toISOString() } : { status: 'draft' }
    } else if (!m) {
      return fail('This action is only for employee posts')
    } else if (action === 'caption') {
      change = { content: await makeCaption(m) }
    } else if (action === 'image') {
      change = { media_urls: [await uploadImage(user.id, await makeImage(m, String(instructions || '').slice(0, 300)))] }
    } else if (action === 'template') {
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
    console.error('Scheduled post update failed:', err)
    return fail(err instanceof Error ? err.message : 'Failed', 500)
  }
}