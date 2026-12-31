'use client'

import { useCallback, useEffect, useState, type ComponentType } from 'react'
import { createPortal } from 'react-dom'
import { AtSign, Check, Loader2, MessageCircleMore, Pencil, Undo2, X } from 'lucide-react'
import { useAuth } from '@/store/AuthContext'
import { uploadPostImage } from '@/lib/supabase/storage'
import { OCCASIONS, templatesForOccasion, type OccasionId } from '@/lib/employee-post/config'
import { PlatformOverrideEditor, type PlatformOverrideValue } from '@/components/features/PlatformOverrideEditor'
import { LinkedinIcon, InstagramIcon, FacebookIcon } from '@/components/features/SocialIcons'
import { GoogleBusinessIcon } from '@/components/features/GoogleBusinessIcon'
import { DevtoIcon } from '@/components/features/DevtoIcon'
import { MastodonIcon } from '@/components/features/MastodonIcon'
import { BlueskyIcon } from '@/components/features/BlueskyIcon'
import { HashnodeIcon } from '@/components/features/HashnodeIcon'

type Overrides = Record<string, PlatformOverrideValue>

interface ScheduledPost {
  id: string
  content: string
  media_urls: string[] | null
  scheduled_at: string
  account_ids: string[] | null
  platform_overrides: Overrides | null
  auto_meta: { name: string; occasion: OccasionId } | null
}

interface Account {
  id: string
  platform: string
  account_name: string
}

const PLATFORMS: Record<string, { label: string; icon: ComponentType<{ className?: string }>; bg: string; limit: number }> = {
  linkedin: { label: 'LinkedIn', icon: LinkedinIcon, bg: '#0A66C2', limit: 1000 },
  instagram: { label: 'Instagram', icon: InstagramIcon, bg: '#d6249f', limit: 1000 },
  facebook: { label: 'Facebook', icon: FacebookIcon, bg: '#1877F2', limit: 1000 },
  threads: { label: 'Threads', icon: AtSign, bg: '#2b2b2b', limit: 500 },
  bluesky: { label: 'Bluesky', icon: BlueskyIcon, bg: '#2b2b2b', limit: 300 },
  mastodon: { label: 'Mastodon', icon: MastodonIcon, bg: '#6364FF', limit: 500 },
  devto: { label: 'Dev.to', icon: DevtoIcon, bg: '#0A0A0A', limit: 5000 },
  hashnode: { label: 'Hashnode', icon: HashnodeIcon, bg: '#2962FF', limit: 5000 },
  google_business: { label: 'Google Business', icon: GoogleBusinessIcon, bg: '#1E293B', limit: 1500 },
  google_chat: { label: 'Google Chat', icon: MessageCircleMore, bg: '#00897B', limit: 4096 },
}

const box = 'rounded-lg border border-border bg-background px-3 py-1.5 text-xs'

const localInput = (iso: string) => {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

const textToHtml = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`)
    .join('')

const titleOf = (post: ScheduledPost) =>
  post.auto_meta
    ? `${post.auto_meta.name}, ${OCCASIONS[post.auto_meta.occasion].label}`
    : post.content.split('\n')[0].slice(0, 60) || 'Post'

// Image poori download hone tak wait karta hai
const preload = (src: string) =>
  new Promise<void>((resolve) => {
    const img = new Image()
    img.onload = img.onerror = () => resolve()
    img.src = src
  })

export function ScheduledAutoPosts() {
  const [posts, setPosts] = useState<ScheduledPost[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)

  const load = useCallback(async (): Promise<ScheduledPost[] | undefined> => {
    const data = await fetch('/api/employee-posts/auto', { cache: 'no-store' }).then((r) => r.json()).catch(() => null)
    if (!data?.success) return
    setAccounts(data.accounts ?? [])
    setPosts(data.posts)
    return data.posts
  }, [])

  useEffect(() => void load(), [load])

  const editing = posts.find((p) => p.id === editingId)

  if (!posts.length) return null
  return (
    <section className="mb-5 space-y-2 rounded-xl border border-primary/30 bg-primary/5 p-4">
      <h2 className="text-sm font-semibold text-foreground">Scheduled posts ({posts.length})</h2>

      {posts.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => setEditingId(p.id)}
          className="flex w-full items-center gap-3 rounded-lg border border-border bg-card p-2.5 text-left transition hover:border-primary"
        >
          {p.media_urls?.[0] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.media_urls[0]} alt="" className="h-11 w-11 shrink-0 rounded-md object-cover" />
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-foreground">{titleOf(p)}</span>
            <span className="block text-xs text-muted-foreground">
              {p.auto_meta ? 'Auto' : 'Manual'}, {new Date(p.scheduled_at).toLocaleString('en-IN')}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-primary">
            <Pencil className="h-3.5 w-3.5" /> Edit
          </span>
        </button>
      ))}

      {editing && (
        <EditPopup
          key={editing.id}
          post={editing}
          accounts={accounts}
          reload={load}
          onClose={() => setEditingId(null)}
        />
      )}
    </section>
  )
}

function AccountPicker({ accounts, selected, onChange }: {
  accounts: Account[]
  selected: string[]
  onChange: (ids: string[]) => void
}) {
  const allSelected = accounts.length > 0 && selected.length === accounts.length
  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])

  return (
    <div className="rounded-xl border border-border bg-muted/10 p-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-foreground">
          Publish to
          <span className="ml-2 text-xs font-normal text-muted-foreground">
            {selected.length} of {accounts.length} selected
          </span>
        </p>
        <button
          type="button"
          onClick={() => onChange(allSelected ? [] : accounts.map((a) => a.id))}
          className="text-xs font-medium text-primary hover:underline"
        >
          {allSelected ? 'Clear all' : 'Select all'}
        </button>
      </div>

      <div className="grid max-h-48 gap-2 overflow-y-auto p-0.5 sm:grid-cols-2">
        {accounts.map((a) => {
          const meta = PLATFORMS[a.platform]
          const Icon = meta?.icon ?? AtSign
          const on = selected.includes(a.id)
          return (
            <button
              key={a.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(a.id)}
              className={`flex items-center gap-2.5 rounded-lg border p-2 text-left transition ${
                on ? 'border-primary bg-primary/10' : 'border-border bg-background hover:border-primary/50'
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${on ? '' : 'opacity-40 grayscale'}`}
                style={{ background: meta?.bg ?? '#64748b' }}
              >
                <Icon className="h-4 w-4 text-white" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-foreground">{a.account_name}</span>
                <span className="block truncate text-xs text-muted-foreground">{meta?.label ?? a.platform}</span>
              </span>
              {on && <Check className="h-4 w-4 shrink-0 text-primary" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function EditPopup({ post, accounts, reload, onClose }: {
  post: ScheduledPost
  accounts: Account[]
  reload: () => Promise<ScheduledPost[] | undefined>
  onClose: () => void
}) {
  const { user } = useAuth()
  const meta = post.auto_meta
  const templates = meta ? templatesForOccasion(meta.occasion) : []

  const [content, setContent] = useState(post.content)
  const [savedContent, setSavedContent] = useState(post.content)
  const [time, setTime] = useState(localInput(post.scheduled_at))
  const [selected, setSelected] = useState<string[]>(
    (post.account_ids ?? []).filter((id) => accounts.some((a) => a.id === id))
  )
  const [overrides, setOverrides] = useState<Overrides>(post.platform_overrides ?? {})
  const [customizing, setCustomizing] = useState<string | null>(null)
  const [template, setTemplate] = useState<string>(templates[0]?.id ?? '')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [dirty, setDirty] = useState(false)

  // Show the new caption after "Regenerate caption" without losing other edits
  if (post.content !== savedContent) {
    setSavedContent(post.content)
    setContent(post.content)
  }

  const platforms = Array.from(new Set(accounts.filter((a) => selected.includes(a.id)).map((a) => a.platform)))
  const tooLong = platforms.filter(
    (p) => PLATFORMS[p] && (overrides[p]?.text ?? content).length > PLATFORMS[p].limit
  )
  const needsImage =
    platforms.includes('instagram') && !post.media_urls?.length && !overrides.instagram?.mediaUrls?.length

  const close = () => {
    if (busy) return
    if (dirty && !window.confirm('Close without saving your changes?')) return
    onClose()
  }

  // Lock page scroll while the popup is open
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  const resetOverride = (platform: string) => {
    setDirty(true)
    setOverrides((prev) => {
      const next = { ...prev }
      delete next[platform]
      return next
    })
  }

  const run = async (action: string, file?: File) => {
    if (action === 'cancel' && !window.confirm('Cancel this scheduled post?')) return
    setBusy(action)
    setError('')
    try {
      let imageUrl: string | undefined
      if (file) {
        if (!user) throw new Error('Please log in again')
        if (file.size > 5 * 1024 * 1024) throw new Error('Image must be under 5MB')
        imageUrl = await uploadPostImage(file, user.id)
      }
      const res = await fetch('/api/employee-posts/auto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: post.id, action, imageUrl, templateId: template, instructions: note,
          ...(action === 'save' && {
            content, accountIds: selected, platformOverrides: overrides,
            scheduledAt: time ? new Date(time).toISOString() : '',
          }),
        }),
      })
      const data = await res.json()
      if (!data.success) throw new Error(data.error)
        const fresh = await reload()
      const newImage = fresh?.find((p) => p.id === post.id)?.media_urls?.[0]
      if (newImage && newImage !== post.media_urls?.[0]) await preload(newImage)
      if (action === 'save' || action === 'cancel') onClose()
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

  const existing = customizing ? overrides[customizing] : undefined

  return createPortal(
    <>
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-3">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit scheduled post"
          className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3">
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-foreground">{titleOf(post)}</h3>
              <p className="text-xs text-muted-foreground">Edit scheduled post</p>
            </div>
            <button type="button" onClick={close} aria-label="Close" className="rounded-md p-1.5 text-muted-foreground hover:bg-muted">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid gap-4 overflow-y-auto p-5 md:grid-cols-[230px_minmax(0,1fr)]">
            <div className="space-y-2">
                         {post.media_urls?.[0] && (
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={post.media_urls[0]} alt={titleOf(post)} className="w-full rounded-lg border border-border" />
                  {['image', 'template', 'upload'].includes(busy) && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-lg bg-black/55 text-white">
                      <Loader2 className="h-7 w-7 animate-spin" />
                      <span className="text-xs font-medium">Updating image…</span>
                    </div>
                  )}
                </div>
              )}
              <label className={`${box} block cursor-pointer text-center font-medium hover:bg-muted`}>
                {busy === 'upload' ? 'Uploading…' : 'Upload new image'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  disabled={!!busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (file) void run('upload', file)
                  }}
                />
              </label>
              {meta && (
                <div className="grid gap-2">
                  <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="AI image change, e.g. blue theme" className={box} />
                  {btn('image', 'Regenerate AI image')}
                  <select value={template} onChange={(e) => setTemplate(e.target.value)} className={box}>
                    {templates.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                  {btn('template', 'Use this template')}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <AccountPicker
                accounts={accounts}
                selected={selected}
                onChange={(ids) => { setSelected(ids); setDirty(true) }}
              />

              <div>
                <p className="mb-1 text-sm font-semibold text-foreground">Common caption</p>
                <textarea
                  value={content}
                  onChange={(e) => { setContent(e.target.value); setDirty(true) }}
                  rows={7}
                  className={`${box} w-full text-sm`}
                />
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">{content.length} characters</p>
                  {meta && btn('caption', 'Regenerate caption')}
                </div>
              </div>

              {platforms.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-sm font-semibold text-foreground">Caption per platform</p>
                  {platforms.map((p) => {
                    const info = PLATFORMS[p]
                    if (!info) return null
                    const Icon = info.icon
                    const custom = !!overrides[p]
                    const length = (overrides[p]?.text ?? content).length
                    const over = length > info.limit
                    return (
                      <div key={p} className={`flex flex-wrap items-center gap-2 rounded-lg border px-2.5 py-2 ${over ? 'border-destructive/40 bg-destructive/5' : 'border-border'}`}>
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full" style={{ background: info.bg }}>
                          <Icon className="h-3.5 w-3.5 text-white" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-foreground">{info.label}</span>
                          <span className={`block text-xs ${over ? 'text-destructive' : 'text-muted-foreground'}`}>
                            {custom ? 'Custom' : 'Common'} caption, {length} / {info.limit}
                          </span>
                        </span>
                        {custom && (
                          <button type="button" onClick={() => resetOverride(p)} className={`${box} flex items-center gap-1 hover:bg-muted`}>
                            <Undo2 className="h-3.5 w-3.5" /> Reset
                          </button>
                        )}
                        <button type="button" onClick={() => setCustomizing(p)} className={`${box} flex items-center gap-1 font-medium text-primary hover:bg-primary/5`}>
                          <Pencil className="h-3.5 w-3.5" /> {custom ? 'Edit' : 'Customize'}
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}

              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-foreground">Publish time</span>
                <input type="datetime-local" value={time} onChange={(e) => { setTime(e.target.value); setDirty(true) }} className={box} />
              </label>
            </div>
          </div>

          <div className="space-y-2 border-t border-border bg-muted/20 px-5 py-3">
            {!selected.length && <p className="text-xs text-destructive">Select at least one account.</p>}
            {tooLong.length > 0 && (
              <p className="text-xs text-destructive">
                Caption is too long for {tooLong.map((p) => PLATFORMS[p].label).join(', ')}. Shorten or customize it.
              </p>
            )}
            {needsImage && <p className="text-xs text-destructive">Instagram needs an image.</p>}
            {error && <p className="text-xs text-destructive">{error}</p>}
            <div className="flex flex-wrap items-center gap-2">
              {btn('cancel', 'Cancel post')}
              <button type="button" onClick={close} disabled={!!busy} className={`${box} ml-auto hover:bg-muted`}>
                Close
              </button>
              <button
                type="button"
                onClick={() => run('save')}
                disabled={!!busy || !selected.length || tooLong.length > 0 || needsImage}
                className="rounded-lg bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                {busy === 'save' ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {customizing && user && (
        <PlatformOverrideEditor
          open={true}
          platform={customizing}
          userId={user.id}
          charLimit={PLATFORMS[customizing].limit}
          requiresImage={customizing === 'instagram'}
          commonValue={{ html: textToHtml(content), text: content, mediaUrls: post.media_urls ?? [] }}
          existingOverride={
            existing
              ? { ...existing, html: existing.html || textToHtml(existing.text), mediaUrls: existing.mediaUrls ?? [] }
              : null
          }
          onClose={() => setCustomizing(null)}
          onSave={(platform: string, value: PlatformOverrideValue) => {
            setOverrides((prev) => ({ ...prev, [platform]: value }))
            setDirty(true)
          }}
          onReset={resetOverride}
        />
      )}
    </>,
    document.body
  )
}