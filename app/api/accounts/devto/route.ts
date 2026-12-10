// app/api/accounts/devto/route.ts
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { verifyDevtoKey } from '@/lib/social/devto'

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const apiKey: string = String(body.apiKey ?? '').trim()

  if (!apiKey) {
    return Response.json(
      { success: false, error: 'Please paste your Dev.to API key' },
      { status: 400 }
    )
  }

  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return Response.json({ success: false, error: 'Not logged in' }, { status: 401 })
  }

  let me: { id: string; username: string }
  try {
    me = await verifyDevtoKey(apiKey)
  } catch (err) {
    return Response.json(
      { success: false, error: err instanceof Error ? err.message : 'Dev.to verification failed' },
      { status: 400 }
    )
  }

  // account_id = Dev.to user id, account_name = username, access_token = API key
  const { error: dbError } = await supabase.from('social_accounts').upsert(
    {
      user_id: user.id,
      platform: 'devto',
      account_name: me.username,
      account_id: me.id,
      access_token: apiKey,
      is_connected: true,
    },
    { onConflict: 'user_id,account_id' }
  )

  if (dbError) {
    console.error('Dev.to save failed:', dbError)
    return Response.json({ success: false, error: dbError.message }, { status: 500 })
  }

  return Response.json({ success: true, handle: me.username })
}