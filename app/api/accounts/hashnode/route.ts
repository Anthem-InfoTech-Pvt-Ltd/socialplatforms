// app/api/accounts/hashnode/route.ts
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { verifyHashnodeToken, checkPublicationPro } from '@/lib/social/hashnode'

function hostOf(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}))
  const token: string = String(body.token ?? '').trim()

  if (!token) {
    return Response.json(
      { success: false, error: 'Please paste your Hashnode Personal Access Token' },
      { status: 400 }
    )
  }

  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return Response.json({ success: false, error: 'Not logged in' }, { status: 401 })
  }

  let me: Awaited<ReturnType<typeof verifyHashnodeToken>>
  try {
    me = await verifyHashnodeToken(token)
  } catch (err) {
    return Response.json(
      { success: false, error: err instanceof Error ? err.message : 'Hashnode verification failed' },
      { status: 400 }
    )
  }

  if (me.publications.length === 0) {
    return Response.json(
      {
        success: false,
        error: 'No Hashnode blog found on this account. Create a blog at hashnode.com first, then connect again.',
      },
      { status: 400 }
    )
  }

  // One row per publication (blog), like one row per Facebook Page.
  // account_id = publication id, account_name = blog title,
  // access_token = the Personal Access Token.
  const rows = me.publications.map((pub) => ({
    user_id: user.id,
    platform: 'hashnode',
    account_name: pub.title || hostOf(pub.url),
    account_id: pub.id,
    access_token: token,
    is_connected: true,
  }))

  const { error: dbError } = await supabase
    .from('social_accounts')
    .upsert(rows, { onConflict: 'user_id,account_id' })

  if (dbError) {
    console.error('Hashnode save failed:', dbError)
    return Response.json({ success: false, error: dbError.message }, { status: 500 })
  }

  // Publishing needs a Pro plan on each blog. Check now so the user finds out
  // immediately instead of at publish time. The accounts are saved either way.
  const proChecks = await Promise.all(
    me.publications.map(async (pub) => ({
      pub,
      hasPro: await checkPublicationPro(token, pub.id),
    }))
  )
  const withoutPro = proChecks.filter((c) => c.hasPro === false).map((c) => c.pub.title || hostOf(c.pub.url))

  const warning =
    withoutPro.length > 0
      ? `Connected, but ${withoutPro.join(', ')} ${withoutPro.length === 1 ? 'does' : 'do'} not have a Hashnode Pro plan. Publishing is refused until you upgrade (blog dashboard → Billing).`
      : undefined

  return Response.json({
    success: true,
    handle: me.username,
    count: me.publications.length,
    warning,
  })
}