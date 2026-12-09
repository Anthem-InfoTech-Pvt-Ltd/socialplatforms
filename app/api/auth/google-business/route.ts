// app/api/auth/google-business/route.ts
//
// Standard Google OAuth 2.0 (plain fetch, no SDK).
// access_type=offline + prompt=consent are both required, or Google only
// returns a refresh_token the very first time a user connects — on a
// reconnect it silently omits it, which breaks token refresh in publish/route.ts.
export async function GET() {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const nextAuthUrl = process.env.NEXTAUTH_URL

  // Without this guard a missing env var ends up as "client_id=undefined" in
  // the Google URL and you get a confusing Google error page instead.
  if (!clientId || !nextAuthUrl) {
    return new Response(
      'Missing Google OAuth configuration (GOOGLE_CLIENT_ID / NEXTAUTH_URL)',
      { status: 500 }
    )
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${nextAuthUrl}/api/auth/google-business/callback`,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/business.manage',
    access_type: 'offline',
    prompt: 'consent',
  })

  return Response.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params}`
  )
}




// // app/api/auth/google-business/route.ts
// //
// // Standard Google OAuth 2.0 (no special SDK needed — plain fetch is fine).
// // access_type=offline + prompt=consent are both required, or Google will
// // only give you a refresh_token the very first time a user ever connects —
// // on a reconnect it silently omits it, which breaks the token-refresh logic
// // in the publish route later.
// export async function GET() {
//   const params = new URLSearchParams({
//     client_id: process.env.GOOGLE_CLIENT_ID!,
//     redirect_uri: `${process.env.NEXTAUTH_URL}/api/auth/google-business/callback`,
//     response_type: 'code',
//     scope: 'https://www.googleapis.com/auth/business.manage',
//     access_type: 'offline',
//     prompt: 'consent',
//   })

//   return Response.redirect(
//     `https://accounts.google.com/o/oauth2/v2/auth?${params}`
//   )
// }