// lib/social/devto.ts
//
// Dev.to (Forem API v1) helpers. No env variables are needed — every user
// pastes their own API key (dev.to/settings/extensions) on the Accounts page,
// and it is stored in social_accounts.access_token like the other platforms.

const DEVTO_API = 'https://dev.to/api'
const DEVTO_TITLE_LIMIT = 120
const DEVTO_MAX_TAGS = 4

// Set to false if you'd rather have every dashboard post land in your Dev.to
// drafts first, and publish it by hand from dev.to/dashboard.
const DEVTO_PUBLISH_IMMEDIATELY = true

function devtoHeaders(apiKey: string): Record<string, string> {
  return {
    'api-key': apiKey,
    Accept: 'application/vnd.forem.api-v1+json',
    'Content-Type': 'application/json',
    'User-Agent': 'social-media-dashboard/1.0',
  }
}

async function safeJson(res: Response): Promise<any> {
  try {
    return await res.json()
  } catch {
    return {}
  }
}

// Used when the user connects the account: proves the key works and tells us
// whose account it is.
export async function verifyDevtoKey(apiKey: string): Promise<{ id: string; username: string }> {
  const res = await fetch(`${DEVTO_API}/users/me`, { headers: devtoHeaders(apiKey) })
  const data = await safeJson(res)

  if (res.status === 401) {
    throw new Error('Invalid Dev.to API key. Generate a new one at dev.to/settings/extensions.')
  }
  if (!res.ok || !data.id) {
    throw new Error(data.error || `Dev.to verification failed (${res.status})`)
  }

  return { id: String(data.id), username: String(data.username ?? 'devto') }
}

// Dev.to posts are articles, so they need a title. We use the first non-empty
// line of the dashboard post as the title and the rest as the body.
// Exported so the compose page preview shows exactly what will be published.
export function splitDevtoTitleAndBody(text: string): { title: string; body: string } {
  const lines = text.split('\n')
  const firstIdx = lines.findIndex((l) => l.trim().length > 0)
  if (firstIdx === -1) return { title: '', body: '' }

  const cleanTitle = lines[firstIdx].replace(/^#{1,6}\s+/, '').trim()
  const rest = lines.slice(firstIdx + 1).join('\n').trim()

  // Very long first line: shorten it for the title and keep the full text as the body
  if (cleanTitle.length > DEVTO_TITLE_LIMIT) {
    return { title: cleanTitle.slice(0, DEVTO_TITLE_LIMIT - 1) + '…', body: text.trim() }
  }

  return { title: cleanTitle, body: rest || cleanTitle }
}

// #hashtags in the post become Dev.to tags (max 4, lowercase letters/numbers).
export function extractDevtoTags(text: string): string[] {
  const found: string[] = []
  const matches = Array.from(text.matchAll(/(?:^|\s)#([A-Za-z][A-Za-z0-9]{1,29})\b/g))

  for (const m of matches) {
    const tag = m[1].toLowerCase()
    if (!found.includes(tag)) found.push(tag)
    if (found.length === DEVTO_MAX_TAGS) break
  }
  return found
}

// Markdown collapses single line breaks into one paragraph; two trailing
// spaces keep the line breaks the user typed in the editor.
function toMarkdownBody(body: string): string {
  return body.replace(/([^\n])\n(?!\n)/g, '$1  \n')
}

export async function publishToDevto(opts: {
  apiKey: string
  plainText: string
  imageUrls: string[]
}): Promise<{ id: string; url: string }> {
  const { apiKey, plainText, imageUrls } = opts

  const { title, body } = splitDevtoTitleAndBody(plainText)
  if (!title) {
    throw new Error('Dev.to needs a title — write it on the first line of your post')
  }

  let bodyMarkdown = toMarkdownBody(body)

  // First image becomes the cover image, the rest go inside the article body.
  const [coverImage, ...extraImages] = imageUrls
  if (extraImages.length > 0) {
    bodyMarkdown += '\n\n' + extraImages.map((url) => `![image](${url})`).join('\n\n')
  }

  const tags = extractDevtoTags(plainText)

  const article: Record<string, any> = {
    title,
    body_markdown: bodyMarkdown,
    published: DEVTO_PUBLISH_IMMEDIATELY,
  }
  if (coverImage) article.main_image = coverImage
  if (tags.length > 0) article.tags = tags

  const res = await fetch(`${DEVTO_API}/articles`, {
    method: 'POST',
    headers: devtoHeaders(apiKey),
    body: JSON.stringify({ article }),
  })
  const data = await safeJson(res)

  if (res.status === 429) {
    throw new Error('Dev.to rate limit reached — wait a minute and try again')
  }
  if (!res.ok || !data.id) {
    throw new Error(
      (typeof data.error === 'string' && data.error) ||
        data.message ||
        `Dev.to publish failed (${res.status})`
    )
  }

  return { id: String(data.id), url: String(data.url ?? '') }
}