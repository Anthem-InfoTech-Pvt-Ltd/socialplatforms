// app/api/accounts/mastodon/route.ts
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { normalizeMastodonHost, verifyMastodonToken } from '@/lib/social/mastodon'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const accessToken: string = String(body.accessToken ?? '').trim()

  if (!body.server || !accessToken) {
    return Response.json(
      { success: false, error: 'Server and access token are required' },
      { status: 400 }
    )
  }

  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return Response.json({ success: false, error: 'Not logged in' }, { status: 401 })
  }

  let host: string
  let me: { id: string; username: string; acct: string }
  try {
    host = normalizeMastodonHost(String(body.server))
    me = await verifyMastodonToken(host, accessToken)
  } catch (err) {
    return Response.json(
      { success: false, error: err instanceof Error ? err.message : 'Mastodon verification failed' },
      { status: 400 }
    )
  }

  const handle = `@${me.username}@${host}`

  // account_id = "<user id>@<server>" so the same person on two servers (or two
  // people with the same numeric id on different servers) never collide.
  const { error: dbError } = await supabase.from('social_accounts').upsert(
    {
      user_id: user.id,
      platform: 'mastodon',
      account_name: handle,
      account_id: `${me.id}@${host}`,
      access_token: accessToken,
      is_connected: true,
    },
    { onConflict: 'user_id,account_id' }
  )

  if (dbError) {
    console.error('Mastodon save failed:', dbError)
    return Response.json({ success: false, error: dbError.message }, { status: 500 })
  }

  return Response.json({ success: true, handle })
}