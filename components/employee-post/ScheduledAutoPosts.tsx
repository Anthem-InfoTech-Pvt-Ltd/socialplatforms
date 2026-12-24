'use client'

import { useCallback, useEffect, useState } from 'react'
import { OCCASIONS, templatesForOccasion, type OccasionId } from '@/lib/employee-post/config'

interface AutoPost {
  id: string
  content: string
  media_urls: string[] | null
  scheduled_at: string
  auto_meta: { name: string; occasion: OccasionId }
}

const box = 'rounded-lg border border-border bg-background px-3 py-1.5 text-xs'
const localInput = (iso: string) => {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export function ScheduledAutoPosts() {
  const [posts, setPosts] = useState<AutoPost[]>([])
  const load = useCallback(async () => {
    const data = await fetch('/api/employee-posts/auto').then((r) => r.json()).catch(() => null)
    if (data?.success) setPosts(data.posts)
  }, [])
  useEffect(() => void load(), [load])

  if (!posts.length) return null
  return (
    <section className="mb-5 space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
      <h2 className="text-sm font-semibold text-foreground">Scheduled employee posts ({posts.length})</h2>
      {posts.map((p) => <Row key={`${p.id}${p.content}${p.scheduled_at}`} post={p} reload={load} />)}
    </section>
  )
}

function Row({ post, reload }: { post: AutoPost; reload: () => Promise<void> }) {
  const { name, occasion } = post.auto_meta
  const templates = templatesForOccasion(occasion)
  const [content, setContent] = useState(post.content)
  const [time, setTime] = useState(localInput(post.scheduled_at))
  const [template, setTemplate] = useState<string>(templates[0].id)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  const run = async (action: string) => {
    if (action === 'cancel' && !window.confirm('Cancel this scheduled post?')) return
    setBusy(action)
    setError('')
    try {
      const res = await fetch('/api/employee-posts/auto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: post.id, action, content, scheduledAt: new Date(time).toISOString(), templateId: template, instructions: note }),
      })
      const data = await res.json()
      if (!data.success) throw new Error(data.error)
      await reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed')
    } finally {
      setBusy('')
    }
  }
  const btn = (action: string, label: string) => (
    <button type="button" disabled={!!busy} onClick={() => run(action)} className={`${box} font-medium hover:bg-muted disabled:opacity-50`}>
      {busy === action ? 'Working…' : label}
    </button>
  )

  return (
    <details className="rounded-lg border border-border bg-card p-3">
      <summary className="cursor-pointer text-sm text-foreground">
        <b>{name}</b>, {OCCASIONS[occasion].label}: {new Date(post.scheduled_at).toLocaleString()}
      </summary>
      <div className="mt-3 grid gap-3 sm:grid-cols-[220px_1fr]">
        <div className="space-y-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.media_urls?.[0]} alt={`Post for ${name}`} className="w-full rounded-lg border border-border" />
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="AI image change, e.g. blue theme" className={`${box} w-full`} />
          {btn('image', 'Regenerate AI image')}
          <select value={template} onChange={(e) => setTemplate(e.target.value)} className={`${box} w-full`}>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
          {btn('template', 'Use this template')}
        </div>
        <div className="space-y-2">
          <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={8} className={`${box} w-full text-sm`} />
          <input type="datetime-local" value={time} onChange={(e) => setTime(e.target.value)} className={box} />
          <div className="flex flex-wrap gap-2">
            {btn('save', 'Save changes')}
            {btn('caption', 'Regenerate caption')}
            {btn('cancel', 'Cancel post')}
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
      </div>
    </details>
  )
}