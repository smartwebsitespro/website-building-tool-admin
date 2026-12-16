// Layout.tsx (admin app, src/components)
// v0.3.2 | 12/15/2026 7:20 PM PST -- 'Portal Live' pill (light green fill, dark green border and text) under the logo in the sidebar header and the phone top bar.
// v0.3.1 | 12/14/2026 11:30 PM PST -- logo centered in the sidebar header and in the phone top bar.
// v0.3.0 | 12/14/2026 10:30 PM PST -- shows the platform logo from Settings top left (the name when there is none) and adds the Settings link.
// v0.2.0 | 12/14/2026 10:00 PM PST -- sidebar layout: Website Building Tool logo top left, links Dashboard, Projects and New project, Sign out at the bottom; on phones it becomes a top bar with a menu button. Projects stays highlighted on a project page.
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Layers, LayoutDashboard, LogOut, Menu, Plus, Settings, X } from 'lucide-react'
import { useAuth } from '../lib/session'

const linkClass = (active: boolean) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`

export default function Layout() {
  const { signOut, call } = useAuth()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [logoUrl, setLogoUrl] = useState('')

  useEffect(() => {
    const load = () => {
      call<{ settings: { platform_logo_url: string | null } }>('GET', '/admin/settings')
        .then(r => setLogoUrl(r.settings.platform_logo_url || ''))
        .catch(() => setLogoUrl(''))
    }
    load()
    window.addEventListener('wbt-logo-changed', load)
    return () => window.removeEventListener('wbt-logo-changed', load)
  }, [call])

  const logo = (
    <Link to="/" className="flex items-center gap-2 text-sm font-bold text-slate-900" onClick={() => setOpen(false)}>
      {logoUrl ? (
        <img src={logoUrl} alt="Website Building Tool" className="max-h-10 max-w-[180px] object-contain" />
      ) : (
        <>
          <Layers size={20} className="text-indigo-600" /> Website Building Tool
        </>
      )}
    </Link>
  )

  const pill = (
    <span className="inline-flex items-center rounded-full border border-green-700 bg-green-100 px-3 py-0.5 text-xs font-semibold text-green-800">Portal Live</span>
  )

  const menu = (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
      <NavLink to="/" end className={({ isActive }) => linkClass(isActive)} onClick={() => setOpen(false)}>
        <LayoutDashboard size={16} /> Dashboard
      </NavLink>
      <NavLink to="/projects" className={({ isActive }) => linkClass(isActive || pathname.indexOf('/p/') === 0)} onClick={() => setOpen(false)}>
        <Layers size={16} /> Projects
      </NavLink>
      <NavLink to="/new" className={({ isActive }) => linkClass(isActive)} onClick={() => setOpen(false)}>
        <Plus size={16} /> New project
      </NavLink>
      <NavLink to="/settings" className={({ isActive }) => linkClass(isActive)} onClick={() => setOpen(false)}>
        <Settings size={16} /> Settings
      </NavLink>
    </nav>
  )

  const foot = (
    <div className="border-t border-slate-200 p-3">
      <div className="mb-2 px-3 text-[10px] font-semibold uppercase text-slate-400">Superadmin</div>
      <button onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100">
        <LogOut size={14} /> Sign out
      </button>
    </div>
  )

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white md:sticky md:top-0 md:flex md:h-screen">
        <div className="flex flex-col items-center justify-center gap-2 border-b border-slate-200 px-5 py-4">
          {logo}
          {pill}
        </div>
        {menu}
        {foot}
      </aside>
      <div className="md:hidden">
        <div className="relative flex flex-col items-center justify-center gap-1 border-b border-slate-200 bg-white px-4 py-2">
          {logo}
          {pill}
          <button onClick={() => setOpen(!open)} aria-label="Menu" className="absolute right-3 top-2 rounded-lg p-2 text-slate-600 hover:bg-slate-100">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {open && (
          <div className="border-b border-slate-200 bg-white">
            {menu}
            {foot}
          </div>
        )}
      </div>
      <main className="min-w-0 flex-1 px-5 py-6 md:px-8 md:py-8">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
