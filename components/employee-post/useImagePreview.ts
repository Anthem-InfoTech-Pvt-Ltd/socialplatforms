// components/employee-post/useImagePreview.ts
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const DEBOUNCE_MS = 600
const CACHE_SIZE = 8

/**
 * Live preview with minimal server calls:
 * - 600ms debounce, stale requests aborted
 * - identical payloads are served from a small in-memory cache (no request)
 */
export function useImagePreview(payload: object | null) {
  const key = payload ? JSON.stringify(payload) : null

  const [url, setUrl] = useState<string | null>(null)
  const [renderedKey, setRenderedKey] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const blobRef = useRef<Blob | null>(null)
  const urlRef = useRef<string | null>(null)
  const cache = useRef(new Map<string, Blob>())
  const reqId = useRef(0)

  const show = useCallback((blob: Blob, k: string) => {
    blobRef.current = blob
    const next = URL.createObjectURL(blob)
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = next
    setUrl(next)
    setRenderedKey(k)
  }, [])

  const run = useCallback(
    async (k: string, force: boolean, signal?: AbortSignal) => {
      const cached = force ? undefined : cache.current.get(k)
      if (cached) {
        show(cached, k)
        setError('')
        setLoading(false)
        return
      }

      const id = ++reqId.current
      setLoading(true)
      setError('')
      try {
        const res = await fetch('/api/employee-posts/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: k,
          signal,
        })
        if (!res.ok) {
          const data = await res.json().catch(() => null)
          throw new Error(data?.error || 'Image generation failed')
        }
        const blob = await res.blob()
        if (id !== reqId.current) return
        cache.current.set(k, blob)
        if (cache.current.size > CACHE_SIZE) cache.current.delete(cache.current.keys().next().value!)
        show(blob, k)
        setLoading(false)
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
        if (id === reqId.current) {
          setError(err instanceof Error ? err.message : 'Image generation failed')
          setLoading(false)
        }
      }
    },
    [show]
  )

  useEffect(() => {
    if (!key) return
    const ctrl = new AbortController()
    const delay = cache.current.has(key) ? 0 : DEBOUNCE_MS
    const t = setTimeout(() => void run(key, false, ctrl.signal), delay)
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [key, run])

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    },
    []
  )

  return {
    url,
    loading,
    error,
    settled: key !== null && renderedKey === key, // preview matches the current settings
    getBlob: () => blobRef.current,
    refresh: () => {
      if (key) void run(key, true)
    },
  }
}