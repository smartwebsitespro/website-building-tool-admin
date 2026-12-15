// App.tsx (admin app, src)
// v0.3.0 | 12/14/2026 10:30 PM PST -- new /settings route.
// v0.2.0 | 12/14/2026 10:00 PM PST -- routes: / is the new Dashboard, /projects is the project list, /new and /p/:slug as before.
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/session'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import ProjectsPage from './pages/ProjectsPage'
import NewProjectPage from './pages/NewProjectPage'
import SettingsPage from './pages/SettingsPage'
import ProjectDetailPage from './pages/ProjectDetailPage'

export default function App() {
  const { token } = useAuth()

  if (!token) {
    return (
      <Routes>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/new" element={<NewProjectPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/p/:slug" element={<ProjectDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
