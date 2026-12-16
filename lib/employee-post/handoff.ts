// lib/employee-post/handoff.ts
// Passes the finished post from /employee-post back to /compose (client only).
const KEY = 'employee-post-handoff'
const MAX_AGE = 30 * 60 * 1000

const blobToDataUri = (b: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(b)
  })

export async function saveEmployeePost(caption: string, image: Blob) {
  const imageDataUri = await blobToDataUri(image)
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ caption, imageDataUri, createdAt: Date.now() }))
  } catch {
    throw new Error('Image is too large to send to the composer. Try the Square format.')
  }
}

function dataUriToFile(uri: string, name: string): File {
  const [head, b64] = uri.split(',')
  const mime = /data:([^;]+)/.exec(head)?.[1] || 'image/jpeg'
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new File([bytes], name, { type: mime })
}

export async function consumeEmployeePost(): Promise<{ caption: string; file: File } | null> {
  const raw = sessionStorage.getItem(KEY)
  if (!raw) return null
  sessionStorage.removeItem(KEY) // one-time use
  try {
    const d = JSON.parse(raw)
    if (Date.now() - d.createdAt > MAX_AGE) return null
    return {
      caption: String(d.caption ?? ''),
      file: dataUriToFile(d.imageDataUri, `employee-post-${Date.now()}.jpg`),
    }
  } catch (err) {
    console.error('[handoff] failed:', err)
    return null
  }
}