import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const { postId, accountIds, scheduledAt } = await request.json()

  if (!postId || !Array.isArray(accountIds) || accountIds.length === 0 || !scheduledAt) {
    return Response.json({ success: false, error: 'Missing postId, accountIds or scheduledAt' }, { status: 400 })
  }

  const when = new Date(scheduledAt)
  if (Number.isNaN(when.getTime()) || when.getTime() < Date.now() + 30_000) {
    return Response.json({ success: false, error: 'Schedule time must be in the future' }, { status: 400 })
  }

  const supabase = await createServerSupabaseClient()

  // Trust the session, not a userId sent from the browser
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  // Only the user's own accounts are allowed
  const ids = Array.from(new Set<string>(accountIds))
  const { data: accounts, error: accError } = await supabase
    .from('social_accounts')
    .select('id, platform')
    .in('id', ids)
    .eq('user_id', user.id)

  if (accError || !accounts || accounts.length !== ids.length) {
    return Response.json({ success: false, error: 'One or more accounts are invalid' }, { status: 400 })
  }

  const platforms = Array.from(new Set(accounts.map((a) => a.platform)))

  const { data: updated, error } = await supabase
    .from('posts')
    .update({
      status: 'scheduled',
      scheduled_at: when.toISOString(),
      account_ids: ids,
      platforms,
      claimed_at: null,
      error: null,
    })
    .eq('id', postId)
    .eq('user_id', user.id)
    .select('id')

  if (error || !updated || updated.length === 0) {
    return Response.json({ success: false, error: error?.message || 'Post not found' }, { status: 404 })
  }

  return Response.json({ success: true })
}