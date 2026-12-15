// DashboardPage.tsx (admin app, src/pages)
// v0.1.0 | 12/14/2026 10:00 PM PST -- admin Dashboard: four count tiles (projects, active, token saved, newsletter on), a list of the projects, and the recent activity across all projects.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useAuth } from '../lib/session'
import type { AuditEntry, Project } from '../lib/types'
import PageHeader from '../components/PageHeader'
import { Badge, Button, Card, Notice, Spinner, formatTime } from '../components/ui'

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-1 text-xs font-semibold uppercase text-slate-400">{label}</div>
      <div className="text-2xl font-bold text-slate-800">{value}</div>
    </div>
  )
}

export default function DashboardPage() {
  const { call } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [entries, setEntries] = useState<AuditEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([call<{ projects: Project[] }>('GET', '/admin/projects'), call<{ entries: AuditEntry[] }>('GET', '/admin/audit?limit=15')])
      .then(([p, a]) => {
        setProjects(p.projects)
        setEntries(a.entries)
      })
      .catch(e => setError(e instanceof Error ? e.message : 'Could not load the dashboard'))
      .finally(() => setLoading(false))
  }, [call])

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Your client projects at a glance."
        actions={
          <Link to="/new">
            <Button>
              <Plus size={14} /> New project
            </Button>
          </Link>
        }
      />
      {error && <Notice tone="error">{error}</Notice>}
      {loading ? (
        <Spinner label="Loading" />
      ) : (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Tile label="Projects" value={projects.length} />
            <Tile label="Active" value={projects.filter(p => p.status === 'active').length} />
            <Tile label="Token saved" value={projects.filter(p => p.connected).length} />
            <Tile label="Newsletter on" value={projects.filter(p => p.modules.indexOf('newsletter') >= 0).length} />
          </div>
          <Card title="Projects" actions={<Link to="/projects" className="text-xs text-indigo-600">See all</Link>}>
            {projects.length === 0 ? (
              <p className="text-sm text-slate-400">No projects yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {projects.slice(0, 8).map(p => (
                  <Link key={p.slug} to={'/p/' + p.slug} className="flex flex-wrap items-center justify-between gap-2 py-2 hover:bg-slate-50">
                    <span className="text-sm font-medium text-slate-800">{p.name}</span>
                    <span className="flex gap-2">
                      <Badge tone={p.status === 'active' ? 'green' : 'red'}>{p.status}</Badge>
                      <Badge tone={p.connected ? 'green' : 'amber'}>{p.connected ? 'token saved' : 'no token'}</Badge>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Card>
          <Card title="Recent activity">
            {entries.length === 0 ? (
              <p className="text-sm text-slate-400">Nothing yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-slate-400">
                      <th className="py-1 pr-3">When</th>
                      <th className="py-1 pr-3">Who</th>
                      <th className="py-1 pr-3">What</th>
                      <th className="py-1 pr-3">Project</th>
                      <th className="py-1">Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map(a => (
                      <tr key={a.id} className="border-t border-slate-100 align-top">
                        <td className="whitespace-nowrap py-1 pr-3">{formatTime(a.ts)}</td>
                        <td className="py-1 pr-3">{a.actor}</td>
                        <td className="py-1 pr-3">{a.action}</td>
                        <td className="py-1 pr-3">{a.project_slug ?? '-'}</td>
                        <td className="py-1 text-slate-500">{a.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
