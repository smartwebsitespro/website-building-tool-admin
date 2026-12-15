import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/session'
import type { BuildType, Project } from '../lib/types'
import { BUILD_TYPES, MODULES, SLUG_PATTERN, moduleAllowed } from '../lib/modules'
import { Button, Card, Field, Notice, inputClass } from '../components/ui'
import PageHeader from '../components/PageHeader'

export default function NewProjectPage() {
  const { call } = useAuth()
  const navigate = useNavigate()
  const [slug, setSlug] = useState('')
  const [name, setName] = useState('')
  const [build, setBuild] = useState<BuildType>('wordpress')
  const [locationId, setLocationId] = useState('')
  const [domain, setDomain] = useState('')
  const [modules, setModules] = useState<string[]>(['newsletter'])
  const [canReplace, setCanReplace] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const toggle = (id: string) => setModules(m => (m.indexOf(id) >= 0 ? m.filter(x => x !== id) : [...m, id]))

  const changeBuild = (b: BuildType) => {
    setBuild(b)
    setModules(m => m.filter(id => moduleAllowed(id, b)))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const cleanSlug = slug.trim().toLowerCase()
    if (!SLUG_PATTERN.test(cleanSlug)) {
      setError('The address name must be 3 to 40 characters: lowercase letters, numbers and hyphens.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await call<{ project: Project }>('POST', '/admin/projects', {
        slug: cleanSlug,
        name: name.trim(),
        build_type: build,
        location_id: locationId.trim(),
        domain: domain.trim(),
        modules,
        client_can_replace_pit: canReplace,
      })
      navigate(`/p/${cleanSlug}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the project')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="max-w-3xl">
      <PageHeader title="New project" description="Create a client project, choose its build type and its modules." />
      {error && <Notice tone="error">{error}</Notice>}
      <Card title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name">
            <input className={inputClass} value={name} onChange={e => setName(e.target.value)} placeholder="Smart Websites Pro" required />
          </Field>
          <Field label="Address name" hint="Used for the client portal address, e.g. smart-websites-pro">
            <input className={inputClass} value={slug} onChange={e => setSlug(e.target.value)} placeholder="smart-websites-pro" required />
          </Field>
          <Field label="CRM location id">
            <input className={inputClass} value={locationId} onChange={e => setLocationId(e.target.value)} />
          </Field>
          <Field label="Custom domain (optional)">
            <input className={inputClass} value={domain} onChange={e => setDomain(e.target.value)} placeholder="www.example.com" />
          </Field>
        </div>
      </Card>
      <Card title="Build type">
        <div className="grid gap-3 sm:grid-cols-3">
          {BUILD_TYPES.map(b => (
            <button
              type="button"
              key={b.id}
              onClick={() => changeBuild(b.id)}
              className={`rounded-xl border-2 p-4 text-left ${build === b.id ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 hover:border-indigo-300'}`}
            >
              <div className="text-sm font-bold">{b.label}</div>
              <div className="mt-1 text-xs text-slate-500">{b.hint}</div>
            </button>
          ))}
        </div>
      </Card>
      <Card title="Modules">
        {MODULES.map(m => {
          const ok = moduleAllowed(m.id, build)
          return (
            <label key={m.id} className={`flex items-start gap-3 py-1.5 ${ok ? '' : 'opacity-40'}`}>
              <input type="checkbox" className="mt-1" disabled={!ok} checked={ok && modules.indexOf(m.id) >= 0} onChange={() => toggle(m.id)} />
              <span>
                <span className="block text-sm font-medium">{m.label}</span>
                <span className="block text-xs text-slate-500">{ok ? m.description : 'Not available for this build type'}</span>
              </span>
            </label>
          )
        })}
      </Card>
      <Card title="Account connection">
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1" checked={canReplace} onChange={e => setCanReplace(e.target.checked)} />
          <span>
            <span className="block text-sm font-medium">Client may replace the connection token</span>
            <span className="block text-xs text-slate-500">Off by default. You enter the token after the project is created.</span>
          </span>
        </label>
      </Card>
      <Button type="submit" busy={busy} disabled={!name || !slug}>
        Create project
      </Button>
    </form>
  )
}
