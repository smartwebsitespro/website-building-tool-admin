import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Layers } from 'lucide-react'
import { useAuth } from '../lib/session'
import { Button, Field, Notice, inputClass } from '../components/ui'

export default function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const [key, setKey] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await signIn(key)
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto mt-[12vh] max-w-sm rounded-2xl border border-slate-200 bg-white p-7">
      <div className="mb-1 flex items-center gap-2 text-lg font-bold">
        <Layers size={20} className="text-indigo-600" /> Website Building Tool
      </div>
      <p className="mb-5 text-sm text-slate-500">Superadmin sign-in</p>
      {error && <Notice tone="error">{error}</Notice>}
      <form onSubmit={submit}>
        <Field label="Admin key">
          <input className={inputClass} type="password" autoComplete="off" value={key} onChange={e => setKey(e.target.value)} />
        </Field>
        <Button type="submit" busy={busy} disabled={!key}>
          Sign in
        </Button>
      </form>
    </div>
  )
}
