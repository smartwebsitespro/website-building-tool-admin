import { Link, NavLink, Outlet } from 'react-router-dom'
import { Layers, LogOut, Plus } from 'lucide-react'
import { useAuth } from '../lib/session'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`

export default function Layout() {
  const { signOut } = useAuth()
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Link to="/" className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Layers size={18} className="text-indigo-600" /> Website Building Tool
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-500">Superadmin</span>
          </Link>
          <nav className="flex items-center gap-2">
            <NavLink to="/" end className={linkClass}>
              Projects
            </NavLink>
            <NavLink to="/new" className={linkClass}>
              <span className="inline-flex items-center gap-1">
                <Plus size={14} /> New project
              </span>
            </NavLink>
            <button onClick={signOut} className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm text-slate-500 hover:bg-slate-100">
              <LogOut size={14} /> Sign out
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-6">
        <Outlet />
      </main>
    </div>
  )
}
