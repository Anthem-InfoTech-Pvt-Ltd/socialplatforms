import { createServerSupabaseClient } from '@/lib/supabase/server'

// LinkedIn API versions YYYYMM format mein hote hain. Docs mein check karke
// koi supported version .env mein LINKEDIN_API_VERSION se set kar sakte hain.
const LI_VERSION = process.env.LINKEDIN_API_VERSION || '202606'

export async function GET(request: Request) {
  const base = process.env.NEXTAUTH_URL
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const error = searchParams.get('error')

  if (error || !code) {
    return Response.redirect(`${base}/accounts?error=linkedin_denied`)
  }

  const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: `${base}/api/auth/linkedin/callback`,
      client_id: process.env.LINKEDIN_CLIENT_ID!,
      client_secret: process.env.LINKEDIN_CLIENT_SECRET!,
    }),
  })
  const tokenData = await tokenRes.json()

  if (tokenData.error || !tokenData.access_token) {
    return Response.redirect(`${base}/accounts?error=token_failed`)
  }

  const accessToken: string = tokenData.access_token
  const liHeaders = {
    Authorization: `Bearer ${accessToken}`,
    'LinkedIn-Version': LI_VERSION,
    'X-Restli-Protocol-Version': '2.0.0',
  }

  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return Response.redirect(`${base}/login`)
  }

  // Jin company pages ka ye user ADMINISTRATOR hai
  const aclRes = await fetch(
    'https://api.linkedin.com/rest/organizationAcls?q=roleAssignee&role=ADMINISTRATOR&state=APPROVED&count=100',
    { headers: liHeaders }
  )
  const aclData = await aclRes.json()
  console.log('LinkedIn organizationAcls:', JSON.stringify(aclData, null, 2))

  if (!aclRes.ok || !Array.isArray(aclData.elements) || aclData.elements.length === 0) {
    return Response.redirect(`${base}/accounts?error=linkedin_no_pages`)
  }

  const rows: any[] = []

  for (const el of aclData.elements) {
    const orgUrn: string = el.organization // urn:li:organization:123
    const orgId = orgUrn.split(':').pop()

    let name = `LinkedIn Page ${orgId}`
    try {
      const orgRes = await fetch(`https://api.linkedin.com/rest/organizations/${orgId}`, {
        headers: liHeaders,
      })
      const org = await orgRes.json()
      if (org.localizedName) name = org.localizedName
    } catch {
      // naam na mile to fallback naam chalega
    }

    rows.push({
      user_id: user.id,
      platform: 'linkedin',
      account_name: name,
      account_id: orgUrn, // poora URN save kar rahe hain
      access_token: accessToken,
      is_connected: true,
    })
  }

  // Personal profile ka id bhi isi response se mil jata hai (roleAssignee)
  const personUrn: string | undefined = aclData.elements[0]?.roleAssignee
  if (personUrn) {
    rows.push({
      user_id: user.id,
      platform: 'linkedin',
      account_name: 'LinkedIn Profile (personal)',
      account_id: personUrn,
      access_token: accessToken,
      is_connected: true,
    })
  }

  await supabase.from('social_accounts').upsert(rows, { onConflict: 'user_id,account_id' })

  return Response.redirect(`${base}/accounts?connected=linkedin`)
}