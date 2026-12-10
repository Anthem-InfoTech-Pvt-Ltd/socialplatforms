// lib/social/mastodon.ts
//
// Mastodon helpers. No env variables are needed — every user pastes their
// server (e.g. mastodon.social) and an access token on the Accounts page.
//
// social_accounts mapping:
//   account_id   = "<mastodon user id>@<server host>"   (unique per user+server)
//   account_name = "@username@server"
//   access_token = the access token from Preferences → Development

const REQUEST_TIMEOUT_MS = 20_000
const DEFAULT_MAX_CHARS = 500
const DEFAULT_MAX_MEDIA = 4

const HOST_REGEX =
  /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/
const BLOCKED_SUFFIXES = ['.local', '.localhost', '.internal', '.lan', '.home', '.corp', '.intranet']

// Accepts "mastodon.social", "https://mastodon.social/@me" or "@me@mastodon.social"
// and returns just the host. The server only ever talks to real public domain
// names (no IPs, no localhost, no internal suffixes) because the host is typed
// in by a user and our server makes the request.
export function normalizeMastodonHost(input: string): string {
  let value = input.trim().toLowerCase()
  value = value.replace(/^https?:\/\//, '').replace(/[/?#].*$/, '').replace(/^@/, '')
  if (value.includes('@')) value = value.split('@').pop() ?? ''

  if (
    !HOST_REGEX.test(value) ||
    value === 'localhost' ||
    BLOCKED_SUFFIXES.some((suffix) => value.endsWith(suffix))
  ) {
    throw new Error('Enter a valid Mastodon server name, for example mastodon.social')
  }
  return value
}

export function parseMastodonAccountId(accountId: string): { remoteId: string; host: string } {
  const at = accountId.indexOf('@')
  if (at === -1) {
    throw new Error('Mastodon account is saved in an unknown format — reconnect it')
  }
  return {
    remoteId: accountId.slice(0, at),
    host: normalizeMastodonHost(accountId.slice(at + 1)),
  }
}

function api(host: string, path: string, init: RequestInit = {}) {
  return fetch(`https://${host}${path}`, {
    ...init,
    // Never follow redirects: the Authorization header must only go to the
    // server the user entered.
    redirect: 'error',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
}

async function safeJson(res: Response): Promise<any> {
  try {
    return await res.json()
  } catch {
    return {}
  }
}

function authHeader(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` }
}

// Used when the user connects the account.
export async function verifyMastodonToken(
  host: string,
  token: string
): Promise<{ id: string; username: string; acct: string }> {
  let res: Response
  try {
    res = await api(host, '/api/v1/accounts/verify_credentials', { headers: authHeader(token) })
  } catch {
    throw new Error(`Could not reach ${host}. Check the server name and try again.`)
  }

  const data = await safeJson(res)

  if (res.status === 401) {
    throw new Error('This access token is not valid for that server.')
  }
  if (res.status === 403) {
    throw new Error(
      'The token is missing a scope. Create the app again with read:accounts, write:statuses and write:media.'
    )
  }
  if (!res.ok || !data.id) {
    throw new Error(data.error || 'That server did not respond like a Mastodon server.')
  }

  return {
    id: String(data.id),
    username: String(data.username),
    acct: String(data.acct ?? data.username),
  }
}

// Every Mastodon server sets its own limits (500 characters is only the
// default). Ask the server; fall back to the defaults if it won't say.
async function getInstanceLimits(host: string): Promise<{ maxChars: number; maxMedia: number }> {
  try {
    const res = await api(host, '/api/v2/instance')
    if (!res.ok) throw new Error('no v2 instance info')
    const data = await safeJson(res)
    return {
      maxChars: Number(data?.configuration?.statuses?.max_characters) || DEFAULT_MAX_CHARS,
      maxMedia: Number(data?.configuration?.statuses?.max_media_attachments) || DEFAULT_MAX_MEDIA,
    }
  } catch {
    return { maxChars: DEFAULT_MAX_CHARS, maxMedia: DEFAULT_MAX_MEDIA }
  }
}

// Mastodon counts characters as Unicode code points.
function truncateCodePoints(text: string, limit: number): string {
  const chars = Array.from(text)
  if (chars.length <= limit) return text
  console.warn(`Mastodon post too long (${chars.length} chars) — truncating to ${limit}`)
  return chars.slice(0, limit - 1).join('') + '…'
}

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
}

async function uploadMedia(host: string, token: string, imageUrl: string): Promise<string> {
  const imgRes = await fetch(imageUrl)
  if (!imgRes.ok) throw new Error('Could not download the image for Mastodon')

  const buffer = await imgRes.arrayBuffer()
  const mime = imgRes.headers.get('content-type')?.split(';')[0] || 'image/jpeg'

  const form = new FormData()
  form.append('file', new Blob([buffer], { type: mime }), `image.${EXTENSION_BY_MIME[mime] ?? 'jpg'}`)

  const uploadRes = await api(host, '/api/v2/media', {
    method: 'POST',
    headers: authHeader(token), // no Content-Type: fetch adds the multipart boundary
    body: form,
  })
  const media = await safeJson(uploadRes)

  if (!uploadRes.ok || !media.id) {
    throw new Error(media.error || `Mastodon image upload failed (${uploadRes.status})`)
  }

  // 202 = accepted but still processing. A status can only use the media once
  // GET /api/v1/media/:id returns 200 (206 means "not ready yet").
  if (uploadRes.status === 202) {
    let ready = false
    for (let attempt = 0; attempt < 15 && !ready; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 1500))
      const check = await api(host, `/api/v1/media/${media.id}`, { headers: authHeader(token) })
      ready = check.status === 200
    }
    if (!ready) {
      throw new Error('Mastodon is still processing the image — try again in a minute')
    }
  }

  return String(media.id)
}

export async function publishToMastodon(opts: {
  accountId: string
  token: string
  text: string
  imageUrls: string[]
  idempotencyKey: string
}): Promise<{ id: string; url: string }> {
  const { accountId, token, text, imageUrls, idempotencyKey } = opts
  const { host } = parseMastodonAccountId(accountId)

  const limits = await getInstanceLimits(host)
  const status = truncateCodePoints(text, limits.maxChars)

  const mediaIds: string[] = []
  for (const url of imageUrls.slice(0, limits.maxMedia)) {
    mediaIds.push(await uploadMedia(host, token, url))
  }

  const body: Record<string, any> = { status, visibility: 'public' }
  if (mediaIds.length > 0) body.media_ids = mediaIds

  const res = await api(host, '/api/v1/statuses', {
    method: 'POST',
    headers: {
      ...authHeader(token),
      'Content-Type': 'application/json',
      // If the same post is retried within an hour, Mastodon returns the
      // first status instead of creating a duplicate.
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify(body),
  })
  const data = await safeJson(res)

  if (res.status === 429) {
    throw new Error('Mastodon rate limit reached — wait a few minutes and try again')
  }
  if (res.status === 403) {
    throw new Error('Mastodon token is missing the write:statuses scope — reconnect the account')
  }
  if (!res.ok || !data.id) {
    throw new Error(data.error || `Mastodon publish failed (${res.status})`)
  }

  return { id: String(data.id), url: String(data.url ?? '') }
}