import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const BATCH_SIZE = 10

export async function GET(request: Request) {
  // Vercel cron sends CRON_SECRET (if set). External cron can send OTP_SECRET.
  const secret = process.env.CRON_SECRET || process.env.OTP_SECRET
  const auth = request.headers.get('authorization')
  const validTokens = [process.env.CRON_SECRET, process.env.OTP_SECRET].filter(Boolean)

  if (!secret || !auth || !validTokens.some((t) => auth === `Bearer ${t}`)) {
    return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )

  const now = new Date()
  const origin = new URL(request.url).origin

  // Claimed >10 min ago and still "scheduled" = run died midway. Mark failed (never retry → no double post).
  await supabase
    .from('posts')
    .update({ status: 'failed', error: 'Publishing timed out' })
    .eq('status', 'scheduled')
    .lt('claimed_at', new Date(now.getTime() - 10 * 60 * 1000).toISOString())

  const { data: due, error } = await supabase
    .from('posts')
    .select('id, account_ids')
    .eq('status', 'scheduled')
    .is('claimed_at', null)
    .is('deleted_at', null)
    .lte('scheduled_at', now.toISOString())
    .order('scheduled_at', { ascending: true })
    .limit(BATCH_SIZE)

  if (error) {
    return Response.json({ success: false, error: error.message }, { status: 500 })
  }

  const processed: { id: string; ok: boolean; error?: string }[] = []

  for (const post of due ?? []) {
    // Atomic claim: only one run can win this update
    const { data: claimed } = await supabase
      .from('posts')
      .update({ claimed_at: new Date().toISOString() })
      .eq('id', post.id)
      .eq('status', 'scheduled')
      .is('claimed_at', null)
      .select('id')

    if (!claimed || claimed.length === 0) continue

    const accountIds: string[] = post.account_ids ?? []
    if (accountIds.length === 0) {
      await supabase.from('posts').update({ status: 'failed', error: 'No accounts selected' }).eq('id', post.id)
      processed.push({ id: post.id, ok: false, error: 'No accounts selected' })
      continue
    }

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'x-cron-secret': secret,
      }
      // Only needed if Vercel Deployment Protection is on
      if (process.env.VERCEL_AUTOMATION_BYPASS_SECRET) {
        headers['x-vercel-protection-bypass'] = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
      }

      const res = await fetch(`${origin}/api/posts/publish`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ postId: post.id, accountIds }),
        redirect: 'manual',
      })

      if (res.status >= 300 && res.status < 400) {
        throw new Error(`Publish route redirected (${res.status})`)
      }

      const text = await res.text()
      let data: any = {}
      try { data = JSON.parse(text) } catch { }

      // Publish route ran and already saved status/error itself — don't overwrite it
      if (Array.isArray(data.results)) {
        processed.push({ id: post.id, ok: !!data.success })
        continue
      }

      const detail = typeof data.error === 'string' ? data.error : text.slice(0, 300)
      throw new Error(`Publish failed (${res.status}): ${detail}`)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      await supabase.from('posts').update({ status: 'failed', error: message }).eq('id', post.id)
      processed.push({ id: post.id, ok: false, error: message })
    }
  }

  return Response.json({ success: true, count: processed.length, processed })
}