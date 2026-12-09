// app/api/accounts/bluesky/route.ts
import { createServerSupabaseClient } from '@/lib/supabase/server'

const BSKY = 'https://bsky.social'

export async function POST(request: Request) {
  const { identifier, appPassword } = await request.json()

  if (!identifier?.trim() || !appPassword?.trim()) {
    return Response.json(
      { success: false, error: 'Handle and app password are required' },
      { status: 400 }
    )
  }

  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return Response.json(
      { success: false, error: 'Not authenticated' },
      { status: 401 }
    )
  }

  // Verify the credentials by creating a session
  const sessionRes = await fetch(`${BSKY}/xrpc/com.atproto.server.createSession`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifier: identifier.trim().replace(/^@/, ''),
      password: appPassword.trim(),
    }),
  })
  const session = await sessionRes.json()

  if (!sessionRes.ok || !session.did) {
    return Response.json(
      { success: false, error: session.message || 'Invalid handle or app password' },
      { status: 400 }
    )
  }

  // account_id = DID (permanent, even if the handle changes later)
  // access_token = app password. A fresh session is created on every publish,
  // so there is no short-lived token to store, expire or refresh.
  const { error } = await supabase.from('social_accounts').upsert(
    {
      user_id: user.id,
      platform: 'bluesky',
      account_name: session.handle,
      account_id: session.did,
      access_token: appPassword.trim(),
      is_connected: true,
    },
    { onConflict: 'user_id,account_id' }
  )

  if (error) {
    return Response.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }

  return Response.json({ success: true, handle: session.handle })
}