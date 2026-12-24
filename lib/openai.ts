const API = 'https://api.openai.com/v1'
const auth = () => ({ Authorization: `Bearer ${process.env.OPENAI_API_KEY}` })

export async function openaiJSON(system: string, user: string): Promise<any> {
  const res = await fetch(`${API}/responses`, {
    method: 'POST',
    headers: { ...auth(), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-6-luna',
      instructions: system,
      input: `${user}\nReply with JSON only.`,
      max_output_tokens: 4000,
      text: { format: { type: 'json_object' } },
    }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error?.message || 'OpenAI request failed')
  const text = (data.output ?? [])
    .flatMap((o: any) => o.content ?? [])
    .filter((c: any) => c.type === 'output_text')
    .map((c: any) => c.text)
    .join('')
  return JSON.parse(text)
}

export async function openaiImage(prompt: string, images: Buffer[]): Promise<Buffer> {
  const form = new FormData()
  form.append('model', process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2.6-sunburst')
  form.append('prompt', prompt)
  form.append('size', '1024x1024')
  form.append('quality', 'high')
  form.append('output_format', 'jpeg')
  images.forEach((b, i) => form.append('image[]', new Blob([new Uint8Array(b)], { type: 'image/png' }), `ref-${i}.png`))
  const res = await fetch(`${API}/images/edits`, { method: 'POST', headers: auth(), body: form })
  const data = await res.json()
  if (!res.ok || !data.data?.[0]?.b64_json) throw new Error(data.error?.message || 'OpenAI image failed')
  return Buffer.from(data.data[0].b64_json, 'base64')
}