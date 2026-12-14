import { createClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const BATCH_SIZE = 10

export async function GET(request: Request) {
  // Vercel automatically sends "Authorization: Bearer <OTP_SECRET>"
  const secret = process.env.OTP_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )

  const now = new Date()
  const origin = new URL(request.url).origin

  // A post claimed >10 min ago and still "scheduled" means the run died midway.
  // Mark it failed instead of retrying, so it can never be published twice.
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
      // The publish route updates status (published / failed) itself
      const res = await fetch(`${origin}/api/posts/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-cron-secret': secret },
        body: JSON.stringify({ postId: post.id, accountIds }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.success) throw new Error(data.error || `Publish failed (${res.status})`)
      processed.push({ id: post.id, ok: true })
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      await supabase.from('posts').update({ status: 'failed', error: message }).eq('id', post.id)
      processed.push({ id: post.id, ok: false, error: message })
    }
  }

  return Response.json({ success: true, count: processed.length, processed })
}