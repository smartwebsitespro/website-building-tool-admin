// upload.ts (admin app, src/lib)
// v0.1.0 | 12/14/2026 10:30 PM PST -- sends one image to the worker, which saves it on the media address under <location id or platform>/<directory>/ and returns its public address.
import { API_BASE, ApiError } from './api'

export async function uploadImage(token: string, scope: string, file: File, dir = 'logo'): Promise<string> {
  const fd = new FormData()
  fd.append('file', file)
  fd.append('scope', scope)
  fd.append('dir', dir)
  const res = await fetch(API_BASE + '/admin/media/upload', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd })
  let data: { ok?: boolean; error?: string; url?: string } = {}
  try {
    data = await res.json()
  } catch {
    data = {}
  }
  if (!res.ok || data.ok === false || !data.url) throw new ApiError(data.error ?? 'The upload did not work', res.status)
  return data.url
}
