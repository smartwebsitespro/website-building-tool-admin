import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, RefreshCw } from 'lucide-react'
import { useAuth } from '../lib/session'
import type { Project } from '../lib/types'
import { BUILD_TYPES } from '../lib/modules'
import { Badge, Button, Notice, Spinner } from '../components/ui'

export default function ProjectsPage() {
  const { call } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const r = await call<{ projects: Project[] }>('GET', '/admin/projects')
      setProjects(r.projects)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load projects')
    } finally {
      setLoading(false)
    }
  }, [call])

  useEffect(() => {
    void load()
  }, [load])

  const buildLabel = (id: string) => BUILD_TYPES.find(b => b.id === id)?.label ?? id

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-bold">Projects {!loading && <span className="text-slate-400">({projects.length})</span>}</h1>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => void load()} busy={loading}>
            <RefreshCw size={14} /> Refresh
          </Button>
          <Link to="/new">
            <Button>
              <Plus size={14} /> New project
            </Button>
          </Link>
        </div>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      {loading && projects.length === 0 && <Spinner label="Loading projects" />}
      {!loading && !error && projects.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No projects yet. Create the first one to get started.
        </div>
      )}
      {projects.length > 0 && (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {projects.map(p => (
            <Link key={p.slug} to={`/p/${p.slug}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-slate-50">
              <div>
                <div className="text-sm font-semibold text-slate-900">{p.name}</div>
                <div className="font-mono text-xs text-slate-400">{p.slug}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="blue">{buildLabel(p.build_type)}</Badge>
                <Badge tone={p.status === 'active' ? 'green' : 'red'}>{p.status}</Badge>
                <Badge tone={p.connected ? 'green' : 'amber'}>{p.connected ? 'token saved' : 'no token'}</Badge>
                <Badge tone="slate">{p.modules.length} modules</Badge>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
