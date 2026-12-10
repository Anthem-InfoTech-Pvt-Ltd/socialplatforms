// lib/social/hashnode.ts
//
// Hashnode GraphQL helpers. No required env variables — each user pastes a
// Personal Access Token on the Accounts page; it is stored in
// social_accounts.access_token (one row per Hashnode publication/blog, with
// social_accounts.account_id = the publication id).
//
// IMPORTANT (since May 2026): Hashnode's API is a paid feature. Every
// request that touches a publication, including publishing, needs an active
// Pro plan on that publication (Blog dashboard → Billing → Upgrade to Pro).
//
// The production endpoint is gql-beta.hashnode.com; the old gql.hashnode.com
// now redirects to an announcement page. If Hashnode moves it again you can
// override it without touching code by setting HASHNODE_GQL_URL in .env.

const HASHNODE_GQL = process.env.HASHNODE_GQL_URL || 'https://gql-beta.hashnode.com'
const REQUEST_TIMEOUT_MS = 20_000
const HASHNODE_TITLE_LIMIT = 150
const HASHNODE_MAX_TAGS = 5

export interface HashnodePublication {
  id: string
  title: string
  url: string
}

interface GqlResult {
  data: any
  errors: Array<{ message: string; extensions?: { code?: string } }> | null
  status: number
}

async function gqlRequest(
  token: string,
  query: string,
  variables?: Record<string, any>
): Promise<GqlResult> {
  const res = await fetch(HASHNODE_GQL, {
    method: 'POST',
    headers: {
      // Hashnode takes the raw Personal Access Token (no "Bearer" needed)
      Authorization: token,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })

  let json: any = {}
  try {
    json = await res.json()
  } catch {
    // not JSON (e.g. an HTML redirect page) — handled by the callers below
  }

  return { data: json?.data ?? null, errors: json?.errors ?? null, status: res.status }
}

const PRO_REQUIRED_MESSAGE =
  'This Hashnode publication does not have an active Pro plan. Since May 2026 the Hashnode API is paid — open your blog dashboard → Billing → Upgrade to Pro.'

function friendlyError(result: GqlResult, fallback: string): string {
  const first = result.errors?.[0]
  const message = first?.message ?? ''
  const code = first?.extensions?.code ?? ''

  if (/pro plan/i.test(message)) return PRO_REQUIRED_MESSAGE
  if (code === 'UNAUTHENTICATED' || /unauthenticated|not authenticated|invalid.*token/i.test(message)) {
    return 'Invalid Hashnode token. Generate a new one at hashnode.com/settings/developer.'
  }
  if (message) return message
  if (result.status >= 300 && result.status < 400) {
    return 'Hashnode redirected the request — its API address may have changed. Set HASHNODE_GQL_URL in .env.'
  }
  return fallback
}

// Used when the user connects the account: proves the token works and lists
// the blogs (publications) it can publish to.
export async function verifyHashnodeToken(token: string): Promise<{
  id: string
  username: string
  publications: HashnodePublication[]
}> {
  const result = await gqlRequest(
    token,
    `query Me {
      me {
        id
        username
        publications(first: 20) {
          edges { node { id title url } }
        }
      }
    }`
  )

  const me = result.data?.me
  if (!me) {
    throw new Error(friendlyError(result, 'Hashnode verification failed'))
  }

  const publications: HashnodePublication[] = (me.publications?.edges ?? []).map((edge: any) => ({
    id: String(edge.node.id),
    title: String(edge.node.title ?? edge.node.url ?? 'Hashnode blog'),
    url: String(edge.node.url ?? ''),
  }))

  return { id: String(me.id), username: String(me.username ?? 'hashnode'), publications }
}

// true  = publication has Pro (API will work)
// false = publication is on the free plan (publishing will be refused)
// null  = could not tell — never block connecting because of this
export async function checkPublicationPro(
  token: string,
  publicationId: string
): Promise<boolean | null> {
  // The id is interpolated into the query, so only accept the 24-char hex format
  if (!/^[a-f0-9]{24}$/i.test(publicationId)) return null

  try {
    const result = await gqlRequest(token, `query { publication(id: "${publicationId}") { id } }`)
    if (result.errors?.some((e) => /pro plan/i.test(e.message))) return false
    if (result.data?.publication?.id) return true
    return null
  } catch {
    return null
  }
}

// Hashnode posts are articles, so they need a title: the first non-empty line
// of the dashboard post becomes the title and the rest becomes the body.
// Exported so the compose page preview shows exactly what will be published.
export function splitHashnodeTitleAndBody(text: string): { title: string; body: string } {
  const lines = text.split('\n')
  const firstIdx = lines.findIndex((l) => l.trim().length > 0)
  if (firstIdx === -1) return { title: '', body: '' }

  const cleanTitle = lines[firstIdx].replace(/^#{1,6}\s+/, '').trim()
  const rest = lines.slice(firstIdx + 1).join('\n').trim()

  if (cleanTitle.length > HASHNODE_TITLE_LIMIT) {
    return { title: cleanTitle.slice(0, HASHNODE_TITLE_LIMIT - 1) + '…', body: text.trim() }
  }

  return { title: cleanTitle, body: rest || cleanTitle }
}

// #hashtags in the post become Hashnode tags. Hashnode wants tag OBJECTS with
// a lowercase slug and a display name — plain strings are silently ignored.
export function extractHashnodeTags(text: string): Array<{ slug: string; name: string }> {
  const tags: Array<{ slug: string; name: string }> = []
  const matches = Array.from(text.matchAll(/(?:^|\s)#([A-Za-z][A-Za-z0-9]{1,29})\b/g))

  for (const m of matches) {
    const slug = m[1].toLowerCase()
    if (!tags.some((t) => t.slug === slug)) tags.push({ slug, name: m[1] })
    if (tags.length === HASHNODE_MAX_TAGS) break
  }
  return tags
}

// Markdown collapses single line breaks into one paragraph; two trailing
// spaces keep the line breaks the user typed in the editor.
function toMarkdownBody(body: string): string {
  return body.replace(/([^\n])\n(?!\n)/g, '$1  \n')
}

const PUBLISH_MUTATION = `
  mutation PublishPost($input: PublishPostInput!) {
    publishPost(input: $input) {
      post { id slug url }
    }
  }
`

export async function publishToHashnode(opts: {
  token: string
  publicationId: string
  plainText: string
  imageUrls: string[]
}): Promise<{ id: string; url: string }> {
  const { token, publicationId, plainText, imageUrls } = opts

  const { title, body } = splitHashnodeTitleAndBody(plainText)
  if (!title) {
    throw new Error('Hashnode needs a title — write it on the first line of your post')
  }

  let contentMarkdown = toMarkdownBody(body)

  // First image becomes the cover image, the rest go inside the article body.
  const [coverImage, ...extraImages] = imageUrls
  if (extraImages.length > 0) {
    contentMarkdown += '\n\n' + extraImages.map((url) => `![image](${url})`).join('\n\n')
  }

  const baseInput: Record<string, any> = { publicationId, title, contentMarkdown }
  if (coverImage) baseInput.coverImageOptions = { coverImageURL: coverImage }

  const tags = extractHashnodeTags(plainText)

  const attempt = (input: Record<string, any>) =>
    gqlRequest(token, PUBLISH_MUTATION, { input })

  let result = await attempt(tags.length > 0 ? { ...baseInput, tags } : baseInput)

  // If Hashnode rejects the post only because of a tag, publish it without
  // tags rather than failing. (A GraphQL error means nothing was created, so
  // this retry cannot produce a duplicate.)
  if (!result.data?.publishPost?.post && tags.length > 0 && result.errors?.some((e) => /tag/i.test(e.message))) {
    console.warn('Hashnode rejected the tags — retrying without tags')
    result = await attempt(baseInput)
  }

  const post = result.data?.publishPost?.post
  if (!post?.id) {
    throw new Error(friendlyError(result, `Hashnode publish failed (${result.status})`))
  }

  return { id: String(post.id), url: String(post.url ?? '') }
}