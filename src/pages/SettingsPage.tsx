// SettingsPage.tsx (admin app, src/pages)
// v0.1.0 | 12/14/2026 10:30 PM PST -- Settings page. First setting: Logo (upload, preview, remove). The logo shows top left of this app and in every client portal whose project has no logo of its own.
import { useEffect, useState } from 'react'
import { useAuth } from '../lib/session'
import { uploadImage } from '../lib/upload'
import PageHeader from '../components/PageHeader'
import { Button, Card, Notice } from '../components/ui'

export default function SettingsPage() {
  const { call, token } = useAuth()
  const [logo, setLogo] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [inputKey, setInputKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  useEffect(() => {
    call<{ settings: { platform_logo_url: string | null } }>('GET', '/admin/settings')
      .then(r => setLogo(r.settings.platform_logo_url || ''))
      .catch(e => setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Could not load the settings' }))
  }, [call])

  const save = async (url: string, okText: string) => {
    await call('PUT', '/admin/settings', { platform_logo_url: url })
    setLogo(url)
    window.dispatchEvent(new Event('wbt-logo-changed'))
    setMsg({ tone: 'ok', text: okText })
  }

  const upload = async () => {
    if (!file) return
    setBusy(true)
    setMsg(null)
    try {
      const url = await uploadImage(token, 'platform', file)
      await save(url, 'Logo saved.')
      setFile(null)
      setInputKey(inputKey + 1)
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'The upload did not work' })
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!window.confirm('Remove the logo?')) return
    setBusy(true)
    setMsg(null)
    try {
      await save('', 'Logo removed.')
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Could not remove the logo' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader title="Settings" description="Settings that apply to the whole Website Building Tool." />
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <Card title="Logo">
        <p className="mb-4 text-sm text-slate-600">
          Shown top left of this app, where the name is, and in every client portal whose project has no logo of its own. A client logo is set on that client's project page.
        </p>
        <div className="mb-4 flex h-24 items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4">
          {logo ? <img src={logo} alt="Current logo" className="max-h-16 max-w-[260px] object-contain" /> : <span className="text-sm text-slate-400">No logo yet. The name is shown instead.</span>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            key={inputKey}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
            onChange={e => setFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)}
            className="text-sm"
          />
          <Button onClick={() => void upload()} busy={busy} disabled={!file}>
            Upload logo
          </Button>
          {logo && (
            <Button variant="danger" onClick={() => void remove()} disabled={busy}>
              Remove logo
            </Button>
          )}
        </div>
        <p className="mt-3 text-xs text-slate-400">PNG, JPG, WEBP, GIF or SVG, up to 2 MB. Files are stored on the media address under the platform folder.</p>
      </Card>
    </div>
  )
}
