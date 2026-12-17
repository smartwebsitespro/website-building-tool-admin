// ProjectDetailPage.tsx (superadmin, src/pages)
// v0.8.0 | 12/16/2026 8:33 PM PST -- WooCommerce projects show the new 'WooCommerce sync and monitor' card (components/WooCard.tsx, needs worker v0.8.0) under the Newsletter card. No other change.
// v0.7.0 | 12/14/2026 10:30 PM PST -- Overview card: upload the client logo from your computer (saved on the media address under the project's CRM location id, then set as the project logo).
// v0.6.0 | 12/14/2026 10:10 PM PST -- Newsletter card: body is now a visual (WYSIWYG) editor with an HTML switch, and a 'Test run (nobody is emailed)' option for big-list and interval tests (needs worker v0.7.2); Overview card gets the client logo address; back links go to /projects (new sidebar layout).
// v0.5.0 | 12/14/2026 8:30 PM PST -- new Newsletter card (needs worker v0.7.1): pick a tag and see its contact count, write subject, preview and body, send a test email, schedule a send (start time, batch size, interval), watch progress, cancel, Run due now, and set the per-project throttle cap.
// v0.4.0 | 12/14/2026 3:45 PM PST -- two new buttons 'Fill a draft campaign' and 'Fill + schedule trial' (worker v0.6.4 campaign-trial; the trial schedules a REAL batch to the chosen tag if the CRM accepts it).
// v0.3.0 | 12/14/2026 2:35 PM PST -- new button 'Read a campaign (batch settings)' (worker v0.6.3 campaign-probe, read only).
// v0.2.0 | 12/14/2026 1:45 PM PST -- Newsletter connection check card: new buttons 'Test audience (read only)' and 'Test audience + tagging' (worker v0.6.0 audience-probe route); results table shows milliseconds per call.
// v0.1.0 | 12/13/2026 -- project detail page with the connection check, draft probe and workflow test buttons.
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Copy, ExternalLink } from 'lucide-react'
import { useAuth } from '../lib/session'
import type { AuditEntry, BuildType, CheckResult, ClientUser, Invite, Project } from '../lib/types'
import { BUILD_TYPES, MODULES, moduleAllowed } from '../lib/modules'
import { Badge, Button, Card, Field, Notice, Spinner, formatTime, inputClass } from '../components/ui'
import RichEditor from '../components/RichEditor'
import WooCard from '../components/WooCard'
import { uploadImage } from '../lib/upload'

export default function ProjectDetailPage() {
  const { slug = '' } = useParams()
  const { call } = useAuth()
  const [project, setProject] = useState<Project | null>(null)
  const [users, setUsers] = useState<ClientUser[]>([])
  const [audit, setAudit] = useState<AuditEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  const load = useCallback(async () => {
    try {
      const [p, u, a] = await Promise.all([
        call<{ project: Project }>('GET', `/admin/projects/${slug}`),
        call<{ users: ClientUser[] }>('GET', `/admin/projects/${slug}/users`),
        call<{ entries: AuditEntry[] }>('GET', `/admin/audit?slug=${slug}&limit=20`),
      ])
      setProject(p.project)
      setUsers(u.users)
      setAudit(a.entries)
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not load the project' })
    } finally {
      setLoading(false)
    }
  }, [call, slug])

  useEffect(() => {
    setLoading(true)
    void load()
  }, [load])

  const run = async (action: () => Promise<unknown>, okText: string) => {
    setNotice(null)
    try {
      await action()
      await load()
      setNotice({ tone: 'ok', text: okText })
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'That did not work' })
    }
  }

  if (loading && !project) return <Spinner label="Loading project" />
  if (!project) {
    return (
      <div>
        <Link to="/projects" className="text-sm text-indigo-600">
          Back to projects
        </Link>
        {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      </div>
    )
  }

  return (
    <div className="max-w-4xl">
      <Link to="/projects" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> Projects
      </Link>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-lg font-bold">{project.name}</h1>
        <span className="font-mono text-xs text-slate-400">{project.slug}</span>
        <Badge tone={project.status === 'active' ? 'green' : 'red'}>{project.status}</Badge>
        <Badge tone={project.connected ? 'green' : 'amber'}>{project.connected ? 'token saved' : 'no token'}</Badge>
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <OverviewCard project={project} onSave={(body, text) => run(() => call('PATCH', `/admin/projects/${slug}`, body), text)} />
      <ModulesCard project={project} onSave={modules => run(() => call('PUT', `/admin/projects/${slug}/modules`, { modules }), 'Modules saved.')} />
      <ConnectionCard
        project={project}
        onSave={pit => run(() => call('PUT', `/admin/projects/${slug}/pit`, { pit }), 'Token saved (encrypted).')}
        onClear={() => run(() => call('POST', `/admin/projects/${slug}/pit/clear`), 'Token removed.')}
      />
      <CheckCard
        project={project}
        onRun={() => call<CheckResult>('POST', `/admin/projects/${slug}/newsletter/check`)}
        onDraft={() => call<CheckResult>('POST', `/admin/projects/${slug}/newsletter/draft-probe`, { confirm: true })}
        onWorkflow={email => call<CheckResult>('POST', `/admin/projects/${slug}/newsletter/workflow-probe`, { confirm: true, testEmail: email })}
        onAudience={(tag, writeTest) => call<CheckResult>('POST', `/admin/projects/${slug}/newsletter/audience-probe`, { confirm: true, tag, writeTest })}
        onCampaign={campaignId => call<CheckResult>('POST', `/admin/projects/${slug}/newsletter/campaign-probe`, { confirm: true, campaignId })}
        onTrial={(campaignId, tag, schedule) => call<CheckResult>('POST', `/admin/projects/${slug}/newsletter/campaign-trial`, { confirm: true, campaignId, tag, schedule })}
      />
      <NewsletterCard project={project} />
      {project.build_type === 'woocommerce' && <WooCard project={project} />}
      <ClientsCard
        project={project}
        users={users}
        onInvite={async (email, name) => {
          const r = await call<Invite>('POST', `/admin/projects/${slug}/invites`, { email, name })
          await load()
          return r
        }}
      />
      <Card title="Recent activity">
        {audit.length === 0 ? (
          <p className="text-sm text-slate-400">Nothing yet.</p>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-400">
                <th className="py-1 pr-3">When</th>
                <th className="py-1 pr-3">Who</th>
                <th className="py-1 pr-3">What</th>
                <th className="py-1">Detail</th>
              </tr>
            </thead>
            <tbody>
              {audit.map(a => (
                <tr key={a.id} className="border-t border-slate-100">
                  <td className="py-1 pr-3 whitespace-nowrap">{formatTime(a.ts)}</td>
                  <td className="py-1 pr-3">{a.actor}</td>
                  <td className="py-1 pr-3">{a.action}</td>
                  <td className="py-1 text-slate-500">{a.detail ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}

function OverviewCard({ project, onSave }: { project: Project; onSave: (body: Record<string, unknown>, okText: string) => Promise<void> }) {
  const { token } = useAuth()
  const [uploading, setUploading] = useState(false)
  const [name, setName] = useState(project.name)
  const [build, setBuild] = useState<BuildType>(project.build_type)
  const [locationId, setLocationId] = useState(project.location_id ?? '')
  const [domain, setDomain] = useState(project.domain ?? '')
  const [logoUrl, setLogoUrl] = useState(project.logo_url ?? '')
  const [status, setStatus] = useState<Project['status']>(project.status)
  const [canReplace, setCanReplace] = useState(project.client_can_replace_pit)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setName(project.name)
    setBuild(project.build_type)
    setLocationId(project.location_id ?? '')
    setDomain(project.domain ?? '')
    setLogoUrl(project.logo_url ?? '')
    setStatus(project.status)
    setCanReplace(project.client_can_replace_pit)
  }, [project])

  const uploadLogo = async (f: File) => {
    setUploading(true)
    try {
      const url = await uploadImage(token, project.slug, f)
      setLogoUrl(url)
      await onSave({ logo_url: url }, 'Logo uploaded and saved.')
    } catch (e) {
      window.alert(e instanceof Error ? e.message : 'The upload did not work')
    } finally {
      setUploading(false)
    }
  }

  const save = async () => {
    setBusy(true)
    await onSave(
      { name, build_type: build, location_id: locationId.trim(), domain: domain.trim(), logo_url: logoUrl.trim(), status, client_can_replace_pit: canReplace },
      'Project saved.',
    )
    setBusy(false)
  }

  return (
    <Card title="Overview">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <input className={inputClass} value={name} onChange={e => setName(e.target.value)} />
        </Field>
        <Field label="Build type" hint="Changing it removes modules the new type does not allow">
          <select className={inputClass} value={build} onChange={e => setBuild(e.target.value as BuildType)}>
            {BUILD_TYPES.map(b => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="CRM location id">
          <input className={inputClass} value={locationId} onChange={e => setLocationId(e.target.value)} />
        </Field>
        <Field label="Custom domain">
          <input className={inputClass} value={domain} onChange={e => setDomain(e.target.value)} />
        </Field>
        <Field label="Client logo address" hint="The https address of the logo shown top left in the client portal">
          <input className={inputClass} value={logoUrl} onChange={e => setLogoUrl(e.target.value)} placeholder="https://" />
        </Field>
        <div className="mb-3 sm:col-span-2">
          <span className="mb-1 block text-xs font-semibold text-slate-600">Or upload the logo (PNG, JPG, WEBP, GIF or SVG, up to 2 MB)</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
            disabled={uploading}
            className="text-sm"
            onChange={e => {
              const f = e.target.files && e.target.files[0] ? e.target.files[0] : null
              e.target.value = ''
              if (f) void uploadLogo(f)
            }}
          />
          {uploading && <span className="ml-2 text-xs text-slate-400">Uploading...</span>}
        </div>
        <Field label="Status">
          <select className={inputClass} value={status} onChange={e => setStatus(e.target.value as Project['status'])}>
            <option value="active">active</option>
            <option value="suspended">suspended</option>
          </select>
        </Field>
        <Field label="Client may replace the token">
          <select className={inputClass} value={canReplace ? '1' : '0'} onChange={e => setCanReplace(e.target.value === '1')}>
            <option value="0">No</option>
            <option value="1">Yes</option>
          </select>
        </Field>
      </div>
      <Button onClick={() => void save()} busy={busy}>
        Save project
      </Button>
    </Card>
  )
}

function ModulesCard({ project, onSave }: { project: Project; onSave: (modules: string[]) => Promise<void> }) {
  const [selected, setSelected] = useState<string[]>(project.modules)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setSelected(project.modules)
  }, [project])

  const toggle = (id: string) => setSelected(s => (s.indexOf(id) >= 0 ? s.filter(x => x !== id) : [...s, id]))

  const save = async () => {
    setBusy(true)
    await onSave(selected.filter(id => moduleAllowed(id, project.build_type)))
    setBusy(false)
  }

  return (
    <Card title="Modules">
      {MODULES.map(m => {
        const ok = moduleAllowed(m.id, project.build_type)
        return (
          <label key={m.id} className={`flex items-start gap-3 py-1.5 ${ok ? '' : 'opacity-40'}`}>
            <input type="checkbox" className="mt-1" disabled={!ok} checked={ok && selected.indexOf(m.id) >= 0} onChange={() => toggle(m.id)} />
            <span>
              <span className="block text-sm font-medium">{m.label}</span>
              <span className="block text-xs text-slate-500">{ok ? m.description : 'Not available for this build type'}</span>
            </span>
          </label>
        )
      })}
      <div className="mt-3">
        <Button onClick={() => void save()} busy={busy}>
          Save modules
        </Button>
      </div>
    </Card>
  )
}

function ConnectionCard({ project, onSave, onClear }: { project: Project; onSave: (pit: string) => Promise<void>; onClear: () => Promise<void> }) {
  const [pit, setPit] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    await onSave(pit.trim())
    setPit('')
    setBusy(false)
  }

  return (
    <Card title="Account connection">
      <p className="mb-3 text-sm">
        Status: <b>{project.connected ? 'token saved' : 'no token saved'}</b>
        {project.pit_set_at ? <span className="text-slate-400"> (saved {formatTime(project.pit_set_at)})</span> : null}
      </p>
      <p className="mb-3 text-xs text-slate-500">The token is encrypted when saved and can never be shown again. Save a new one to replace it.</p>
      <Field label="Private integration token">
        <input className={inputClass} type="password" autoComplete="off" value={pit} onChange={e => setPit(e.target.value)} />
      </Field>
      <div className="flex gap-2">
        <Button onClick={() => void save()} busy={busy} disabled={pit.trim().length < 10}>
          Save token
        </Button>
        {project.connected && (
          <Button
            variant="danger"
            onClick={() => {
              if (window.confirm('Remove the stored token for this project?')) void onClear()
            }}
          >
            Remove token
          </Button>
        )}
      </div>
    </Card>
  )
}

function ClientsCard({ project, users, onInvite }: { project: Project; users: ClientUser[]; onInvite: (email: string, name: string) => Promise<Invite> }) {
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [invite, setInvite] = useState<Invite | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const portalUrl = `https://${project.slug}.websitebuildingtool.com`

  const create = async () => {
    setBusy(true)
    setError('')
    setInvite(null)
    try {
      setInvite(await onInvite(email.trim(), name.trim()))
      setEmail('')
      setName('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the code')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card
      title="Client access"
      actions={
        <a href={portalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-indigo-600">
          <ExternalLink size={12} /> {portalUrl.replace('https://', '')}
        </a>
      }
    >
      {error && <Notice tone="error">{error}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Client email">
          <input className={inputClass} type="email" value={email} onChange={e => setEmail(e.target.value)} />
        </Field>
        <Field label="Name (optional)">
          <input className={inputClass} value={name} onChange={e => setName(e.target.value)} />
        </Field>
      </div>
      <Button onClick={() => void create()} busy={busy} disabled={!email}>
        Create one-time sign-in code
      </Button>
      {invite && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="mb-2 text-sm">
            Give this code to <b>{invite.email}</b>. It is shown once, works one time and expires in 7 days.
          </p>
          <div className="flex items-center gap-3">
            <code className="rounded bg-white px-3 py-2 text-xl font-bold tracking-widest">{invite.code}</code>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs text-indigo-600"
              onClick={() => void navigator.clipboard.writeText(invite.code)}
            >
              <Copy size={12} /> Copy
            </button>
          </div>
        </div>
      )}
      <table className="mt-5 w-full text-xs">
        <thead>
          <tr className="text-left text-slate-400">
            <th className="py-1 pr-3">Email</th>
            <th className="py-1 pr-3">Name</th>
            <th className="py-1 pr-3">Last sign-in</th>
            <th className="py-1">Code</th>
          </tr>
        </thead>
        <tbody>
          {users.map(u => (
            <tr key={u.id} className="border-t border-slate-100">
              <td className="py-1 pr-3">{u.email}</td>
              <td className="py-1 pr-3">{u.name ?? ''}</td>
              <td className="py-1 pr-3">{formatTime(u.last_login)}</td>
              <td className="py-1">{u.invited ? 'waiting' : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {users.length === 0 && <p className="mt-2 text-sm text-slate-400">No clients yet.</p>}
    </Card>
  )
}

type NlSend = {
  id: string
  status: string
  subject: string
  tag: string
  total: number
  tagged: number
  failed: number
  pending: number
  batch_size: number
  interval_min: number
  next_run_at: number
  finished_at: number | null
  note: string | null
  dry_run: boolean
}

function whenText(sec: number | null) {
  return sec ? new Date(sec * 1000).toLocaleString() : '-'
}

function NewsletterCard({ project }: { project: Project }) {
  const { call } = useAuth()
  const slug = project.slug
  const q = `?project=${encodeURIComponent(slug)}`
  const enabled = project.connected && (project.modules || []).includes('newsletter')
  const [tags, setTags] = useState<string[]>([])
  const [tag, setTag] = useState('')
  const [count, setCount] = useState<number | null>(null)
  const [subject, setSubject] = useState('')
  const [preview, setPreview] = useState('')
  const [body, setBody] = useState('')
  const [fromName, setFromName] = useState('')
  const [testEmail, setTestEmail] = useState('')
  const [startAt, setStartAt] = useState('')
  const [batch, setBatch] = useState(100)
  const [interval, setIntervalMin] = useState(30)
  const [dryRun, setDryRun] = useState(false)
  const [capBatch, setCapBatch] = useState(100)
  const [capInterval, setCapInterval] = useState(30)
  const [sends, setSends] = useState<NlSend[]>([])
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  const refresh = useCallback(async () => {
    if (!enabled) return
    try {
      const [s, t, c] = await Promise.all([
        call<{ sends: NlSend[] }>('GET', `/portal/newsletter/sends${q}`),
        call<{ tags: string[] }>('GET', `/portal/newsletter/tags${q}`),
        call<{ settings: { batch_size: number; interval_min: number } }>('GET', `/admin/projects/${slug}/newsletter/settings`),
      ])
      setSends(s.sends)
      setTags(t.tags)
      setCapBatch(c.settings.batch_size)
      setCapInterval(c.settings.interval_min)
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Could not load the newsletter data' })
    }
  }, [call, enabled, q, slug])

  useEffect(() => {
    if (!enabled) return
    void refresh()
    const timer = window.setInterval(() => void refresh(), 20000)
    return () => window.clearInterval(timer)
  }, [enabled, refresh])

  useEffect(() => {
    setBatch(capBatch)
    setIntervalMin(capInterval)
  }, [capBatch, capInterval])

  const act = async (label: string, fn: () => Promise<string>) => {
    setBusy(label)
    setMsg(null)
    try {
      setMsg({ tone: 'ok', text: await fn() })
      await refresh()
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'That did not work' })
    } finally {
      setBusy('')
    }
  }

  const pickTag = async (name: string) => {
    setTag(name)
    setCount(null)
    if (!name) return
    try {
      const r = await call<{ count: number }>('GET', `/portal/newsletter/audience${q}&tag=${encodeURIComponent(name)}`)
      setCount(r.count)
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Could not count the contacts' })
    }
  }

  const sendTest = () =>
    void act('test', async () => {
      const r = await call<{ message: string }>('POST', `/portal/newsletter/test${q}`, { email: testEmail.trim(), subject, preview, body, fromName })
      return r.message
    })

  const schedule = () => {
    if (!window.confirm(dryRun ? 'Run a TEST over the contacts tagged ' + tag + ', ' + batch + ' every ' + interval + ' minutes? Nobody is emailed.' : 'Send the newsletter with subject ' + subject + ' to ' + (count === null ? 'all' : count) + ' contacts tagged ' + tag + ', ' + batch + ' every ' + interval + ' minutes? This sends REAL emails.')) return
    void act('schedule', async () => {
      const r = await call<{ total: number; batches: number; estimated_last_batch_at: number }>('POST', `/portal/newsletter/sends${q}`, {
        subject,
        preview,
        body,
        tag,
        fromName,
        startAt: startAt ? new Date(startAt).toISOString() : undefined,
        batchSize: batch,
        intervalMin: interval,
        dryRun,
      })
      return 'Scheduled: ' + r.total + ' contacts in ' + r.batches + ' batch(es). Last batch about ' + whenText(r.estimated_last_batch_at) + '.'
    })
  }

  const runDue = () =>
    void act('due', async () => {
      const r = await call<{ results: unknown[] }>('POST', '/admin/newsletter/run-due')
      return r.results.length === 0 ? 'Nothing was due.' : 'Ran: ' + JSON.stringify(r.results)
    })

  const cancel = (id: string) => {
    if (!window.confirm('Cancel this send? Contacts already tagged have already been emailed.')) return
    void act('cancel', async () => {
      await call('POST', `/portal/newsletter/sends/${id}/cancel${q}`)
      return 'Cancelled.'
    })
  }

  const saveCap = () =>
    void act('cap', async () => {
      await call('PUT', `/admin/projects/${slug}/newsletter/settings`, { batchSize: capBatch, intervalMin: capInterval })
      return 'Throttle cap saved.'
    })

  if (!enabled) {
    return (
      <Card title="Newsletter">
        <p className="text-sm text-slate-400">Save the CRM token and switch on the Newsletter module first.</p>
      </Card>
    )
  }

  const ready = subject.trim() !== '' && body.trim() !== ''

  return (
    <Card title="Newsletter">
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Audience tag" hint={count === null ? 'Pick one of the project tags' : count + ' contacts carry this tag'}>
          <select className={inputClass} value={tag} onChange={e => void pickTag(e.target.value)}>
            <option value="">Choose a tag</option>
            {tags.map(t => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Sender name" hint="Leave empty to use the business name">
          <input className={inputClass} value={fromName} onChange={e => setFromName(e.target.value)} />
        </Field>
      </div>
      <Field label="Subject">
        <input className={inputClass} value={subject} onChange={e => setSubject(e.target.value)} />
      </Field>
      <Field label="Preview text">
        <input className={inputClass} value={preview} onChange={e => setPreview(e.target.value)} />
      </Field>
      <div className="mb-1 text-xs font-semibold text-slate-600">Email body</div>
      <RichEditor value={body} onChange={setBody} />
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <Field label="Send a test to one contact (email must exist in the CRM)">
          <input className={inputClass} type="email" value={testEmail} onChange={e => setTestEmail(e.target.value)} />
        </Field>
        <Button onClick={sendTest} busy={busy === 'test'} disabled={!ready || testEmail.trim() === ''}>
          Send test
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Start at" hint="Empty means now">
          <input className={inputClass} type="datetime-local" value={startAt} onChange={e => setStartAt(e.target.value)} />
        </Field>
        <Field label="Contacts per batch" hint={'Cap ' + capBatch}>
          <input className={inputClass} type="number" min={1} max={dryRun ? 400 : capBatch} value={batch} onChange={e => setBatch(Number(e.target.value))} />
        </Field>
        <Field label="Minutes between batches" hint={'At least ' + capInterval + ', multiples of 5'}>
          <input className={inputClass} type="number" min={dryRun ? 5 : capInterval} step={5} value={interval} onChange={e => setIntervalMin(Number(e.target.value))} />
        </Field>
      </div>
      <label className="mb-3 flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={dryRun} onChange={e => setDryRun(e.target.checked)} />
        <span>
          <b>Test run (nobody is emailed).</b> Reads the whole tag and paces the batches like a real send, so you can check big lists and timing. Ignores the client cap.
        </span>
      </label>
      <div className="mb-4 flex flex-wrap gap-2">
        <Button onClick={schedule} busy={busy === 'schedule'} disabled={!ready || tag === ''}>
          {dryRun ? 'Start test run' : 'Schedule send'}
        </Button>
        <Button onClick={runDue} busy={busy === 'due'}>
          Run due now
        </Button>
      </div>
      <h3 className="mb-1 text-sm font-semibold">Sends</h3>
      {sends.length === 0 ? (
        <p className="mb-4 text-sm text-slate-400">No sends yet.</p>
      ) : (
        <div className="mb-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-400">
                <th className="py-1 pr-3">Status</th>
                <th className="py-1 pr-3">Subject</th>
                <th className="py-1 pr-3">Tag</th>
                <th className="py-1 pr-3">Sent / total</th>
                <th className="py-1 pr-3">Failed</th>
                <th className="py-1 pr-3">Next batch</th>
                <th className="py-1"></th>
              </tr>
            </thead>
            <tbody>
              {sends.map(s => (
                <tr key={s.id} className="border-t border-slate-100 align-top">
                  <td className="py-1 pr-3">
                    <Badge tone={s.status === 'done' ? 'green' : s.status === 'failed' || s.status === 'cancelled' ? 'red' : 'amber'}>{s.status}</Badge>
                  </td>
                  <td className="py-1 pr-3">
                    {s.dry_run && <Badge tone="blue">test</Badge>} {s.subject}
                  </td>
                  <td className="py-1 pr-3">{s.tag}</td>
                  <td className="py-1 pr-3">
                    {s.tagged} / {s.total}
                  </td>
                  <td className="py-1 pr-3">{s.failed}</td>
                  <td className="py-1 pr-3">{s.status === 'sending' || s.status === 'scheduled' ? whenText(s.next_run_at) : whenText(s.finished_at)}</td>
                  <td className="py-1">
                    {(s.status === 'sending' || s.status === 'scheduled') && (
                      <Button variant="danger" onClick={() => cancel(s.id)}>
                        Cancel
                      </Button>
                    )}
                    {s.note && <div className="text-slate-400">{s.note}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <h3 className="mb-1 text-sm font-semibold">Throttle cap for this project</h3>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Max contacts per batch (1-400)">
          <input className={inputClass} type="number" min={1} max={400} value={capBatch} onChange={e => setCapBatch(Number(e.target.value))} />
        </Field>
        <Field label="Min minutes between batches">
          <input className={inputClass} type="number" min={5} step={5} value={capInterval} onChange={e => setCapInterval(Number(e.target.value))} />
        </Field>
        <Button onClick={saveCap} busy={busy === 'cap'}>
          Save cap
        </Button>
      </div>
    </Card>
  )
}

function CheckCard({
  project,
  onRun,
  onDraft,
  onWorkflow,
  onAudience,
  onCampaign,
  onTrial,
}: {
  project: Project
  onRun: () => Promise<CheckResult>
  onDraft: () => Promise<CheckResult>
  onWorkflow: (email: string) => Promise<CheckResult>
  onAudience: (tag: string, writeTest: boolean) => Promise<CheckResult>
  onCampaign: (campaignId: string) => Promise<CheckResult>
  onTrial: (campaignId: string, tag: string, schedule: boolean) => Promise<CheckResult>
}) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<CheckResult | null>(null)
  const [error, setError] = useState('')

  const run = async (draft = false) => {
    setBusy(true)
    setError('')
    try {
      setResult(await (draft ? onDraft() : onRun()))
    } catch (e) {
      setResult(null)
      setError(e instanceof Error ? e.message : 'The check could not run')
    } finally {
      setBusy(false)
    }
  }

  const runWorkflow = async () => {
    const email = window.prompt('Send ONE real test newsletter through the workflow to which contact email?', '')
    if (!email || !email.trim()) return
    if (!window.confirm('This writes test text into the three newsletter values and adds the send tag to the contact ' + email.trim() + ', which makes the workflow email that ONE contact. Continue?')) return
    setBusy(true)
    setError('')
    try {
      setResult(await onWorkflow(email.trim()))
    } catch (e) {
      setResult(null)
      setError(e instanceof Error ? e.message : 'The test could not run')
    } finally {
      setBusy(false)
    }
  }

  const runAudience = async (writeTest: boolean) => {
    const tag = window.prompt('Which tag is the audience to test? (the exact tag name)', 'newsletter-test')
    if (!tag || !tag.trim()) return
    if (writeTest && !window.confirm('This adds the harmless tag wbt-probe to up to 5 contacts that carry the tag "' + tag.trim() + '" and removes it again. Nothing is sent. Continue?')) return
    setBusy(true)
    setError('')
    try {
      setResult(await onAudience(tag.trim(), writeTest))
    } catch (e) {
      setResult(null)
      setError(e instanceof Error ? e.message : 'The audience test could not run')
    } finally {
      setBusy(false)
    }
  }

  const runCampaign = async () => {
    const id = window.prompt('Campaign id to read (24 characters, read only)', '6b206a4f313316ff05c0a17d')
    if (!id || !id.trim()) return
    setBusy(true)
    setError('')
    try {
      setResult(await onCampaign(id.trim()))
    } catch (e) {
      setResult(null)
      setError(e instanceof Error ? e.message : 'The campaign read could not run')
    } finally {
      setBusy(false)
    }
  }

  const runTrial = async (schedule: boolean) => {
    const id = window.prompt('Draft campaign id (24 characters; it must still be a draft)', '6b20712451ccbfdb97bd7eb3')
    if (!id || !id.trim()) return
    const tag = window.prompt('Existing tag to send to', 'newsletter-test')
    if (!tag || !tag.trim()) return
    const text = schedule
      ? 'This replaces the draft body with test text and asks the CRM to schedule a REAL batch send to every contact with the tag "' + tag.trim() + '", starting in 15 minutes. If the CRM accepts it, it goes out unless you cancel it in the CRM. Continue?'
      : 'This replaces the draft body with test text. Nothing is scheduled or sent. Continue?'
    if (!window.confirm(text)) return
    setBusy(true)
    setError('')
    try {
      setResult(await onTrial(id.trim(), tag.trim(), schedule))
    } catch (e) {
      setResult(null)
      setError(e instanceof Error ? e.message : 'The trial could not run')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Newsletter connection check">
      <p className="mb-3 text-xs text-slate-500">
        Runs read-only checks with the saved token against this project's CRM location to see what the token is allowed to do. It sends nothing and changes nothing.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void run()} busy={busy} disabled={!project.connected || !project.location_id}>
          Run read-only check
        </Button>
        <Button
          variant="secondary"
          busy={busy}
          disabled={!project.connected || !project.location_id}
          onClick={() => {
            if (window.confirm('This creates ONE draft campaign named "WBT connection test - safe to delete (never sent)" in the CRM. It is never scheduled or sent. Continue?')) void run(true)
          }}
        >
          Create test draft (never sent)
        </Button>
        <Button variant="secondary" busy={busy} disabled={!project.connected || !project.location_id} onClick={() => void runWorkflow()}>
          Send test through the workflow
        </Button>
        <Button variant="secondary" busy={busy} disabled={!project.connected || !project.location_id} onClick={() => void runAudience(false)}>
          Test audience (read only)
        </Button>
        <Button variant="secondary" busy={busy} disabled={!project.connected || !project.location_id} onClick={() => void runAudience(true)}>
          Test audience + tagging
        </Button>
        <Button variant="secondary" busy={busy} disabled={!project.connected || !project.location_id} onClick={() => void runCampaign()}>
          Read a campaign (batch settings)
        </Button>
        <Button variant="secondary" busy={busy} disabled={!project.connected || !project.location_id} onClick={() => void runTrial(false)}>
          Fill a draft campaign
        </Button>
        <Button variant="secondary" busy={busy} disabled={!project.connected || !project.location_id} onClick={() => void runTrial(true)}>
          Fill + schedule trial
        </Button>
      </div>
      {!project.connected && <p className="mt-2 text-xs text-amber-700">Save a token first.</p>}
      {project.connected && !project.location_id && <p className="mt-2 text-xs text-amber-700">Add the CRM location id first.</p>}
      {error && (
        <div className="mt-3">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      {result && (
        <div className="mt-4">
          <p className="mb-2 text-sm font-semibold">{result.summary}</p>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-400">
                <th className="py-1 pr-3">Check</th>
                <th className="py-1 pr-3">Result</th>
                <th className="py-1 pr-3">Reply</th>
                <th className="py-1">Detail</th>
              </tr>
            </thead>
            <tbody>
              {result.checks.map(c => (
                <tr key={c.id} className="border-t border-slate-100">
                  <td className="py-1 pr-3">{c.label}</td>
                  <td className="py-1 pr-3">
                    <Badge tone={c.ok ? 'green' : 'red'}>{c.ok ? 'allowed' : 'not allowed'}</Badge>
                  </td>
                  <td className="py-1 pr-3 font-mono">{c.status || '-'}</td>
                  <td className="py-1 text-slate-500">
                    {c.detail}
                    {(c as unknown as { ms?: number }).ms ? ' (' + (c as unknown as { ms?: number }).ms + ' ms)' : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
