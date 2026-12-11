// app/api/auth/linkedin/route.ts
export async function GET() {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: process.env.LINKEDIN_CLIENT_ID!,
    redirect_uri: `${process.env.NEXTAUTH_URL}/api/auth/linkedin/callback`,
    // openid/profile hata diye: us product ka access is app ko nahi hai
    scope: 'w_member_social w_organization_social r_organization_social rw_organization_admin',
  })

  return Response.redirect(
    `https://www.linkedin.com/oauth/v2/authorization?${params}`
  )
}