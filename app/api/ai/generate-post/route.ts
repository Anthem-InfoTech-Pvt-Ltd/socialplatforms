import { openaiJSON } from '@/lib/openai'

const PLATFORM_STYLE: Record<string, string> = {
  facebook: 'conversational, moderate emoji, friendly',
  instagram: 'casual, expressive, emoji-friendly, punchy short lines',
  linkedin: 'professional, minimal emoji, value/insight-driven',
}

const FORMAT_GUIDE = `Format every caption like this (never one long paragraph):
- Opening hook line (1-2 sentences)
- A blank line, then body: bulleted list ONLY when listing multiple items, otherwise 1-2 short paragraphs
- A blank line, then a short closing/CTA line
- A blank line, then the hashtags on their own final line
Use "\\n\\n" between blocks and "\\n" before each bullet in the JSON string.`

export async function POST(request: Request) {
  const {
    topic,
    platforms = ['facebook', 'instagram', 'linkedin'],
    tone = 'professional',
    includeHashtags = true,
    includeEmoji = true,
  } = await request.json()

  if (!topic?.trim()) return Response.json({ success: false, error: 'Topic is required' }, { status: 400 })
  if (!Array.isArray(platforms) || platforms.length === 0) {
    return Response.json({ success: false, error: 'Select at least one platform' }, { status: 400 })
  }

  const styleNotes = platforms.map((p: string) => `${p} (${PLATFORM_STYLE[p] ?? 'general'})`).join(', ')
  const system = `You are a social media copywriter.
The user publishes ONE caption to ALL of these platforms: ${styleNotes}. It must work across all of them.
Tone: ${tone}
- ${includeHashtags ? 'Include hashtags on their own final line' : 'Do NOT include hashtags'}
- ${includeEmoji ? 'Use a moderate amount of emojis' : 'Do NOT use any emojis'}
- Caption must stay under 1000 characters
${FORMAT_GUIDE}
JSON shape: { "variants": [{ "text": "..." }] } with exactly 3 distinct variants.`

  try {
    const parsed = await openaiJSON(system, `Topic/brief: ${topic}`)
    if (!Array.isArray(parsed.variants)) throw new Error('Unexpected AI response shape')
    return Response.json({ success: true, variants: parsed.variants })
  } catch (err) {
    console.error('AI post generation failed:', err)
    return Response.json({ success: false, error: err instanceof Error ? err.message : 'Generation failed' }, { status: 500 })
  }
}