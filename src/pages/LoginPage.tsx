import { useEffect, useState, type FormEvent } from 'react'
import { operations } from '../lib/operations'
import { useAuth } from '../hooks/useAuth'
import { useManageAccess } from '../hooks/useManageAccess'
import { navigate } from '../lib/navigation'
import { ApiError } from '../lib/api'
import Link from '../components/Link'
import Arrow from '../components/Arrow'
import './LoginPage.css'

function Credentials({ registerMode }: { registerMode: boolean }) {
  const { login, register } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const heading = registerMode ? 'Create account' : 'Sign in'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    const username = String(data.get('username')).trim()
    const password = String(data.get('password'))
    setBusy(true)
    setError('')
    try {
      if (registerMode) await register({ username, password, displayName: String(data.get('displayName')).trim() })
      else await login({ username, password })
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0
      if (status === 409) setError('That username is taken. Choose another one.')
      else if (status === 401) setError('Incorrect username or password.')
      else if (status === 400) setError('Check your username, password and display name.')
      else if (status === 429) setError('Too many failed attempts. Please wait 15 minutes before trying again.')
      else setError('Couldn’t connect to the account service. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <>
    <h1 className="page-title">{heading}</h1>
    <div className="split">
      <div>
        <h2>Account</h2>
        <p className="account-help">Applying to the club?<br /><Link className="underline" to="/recruit#apply">Apply without an account</Link></p>
      </div>
      <form className="fields account" onSubmit={submit}>
        {registerMode && <label>Display name
          <input name="displayName" autoComplete="nickname" maxLength={50} required />
        </label>}
        <label>Username
          <input name="username" autoComplete="username" autoCapitalize="none" required
            pattern={registerMode ? '[a-z0-9_]{3,20}' : undefined} maxLength={registerMode ? 20 : undefined} />
          {registerMode && <small>3–20 lowercase letters, numbers or underscores</small>}
        </label>
        <label>Password
          <input name="password" type="password" autoComplete={registerMode ? 'new-password' : 'current-password'}
            required minLength={registerMode ? 8 : undefined} maxLength={200} />
          {registerMode && <small>8–200 characters</small>}
        </label>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="actions">
          <button className="primary" type="submit" disabled={busy}>{busy ? 'Please wait…' : heading} <Arrow direction="next" /></button>
          <Link className="underline" to={registerMode ? '/login' : '/login?mode=register'}>
            {registerMode ? 'Sign in' : 'Create account'}
          </Link>
        </div>
      </form>
    </div>
  </>
}

function OperationsLink() {
  const [allowed, setAllowed] = useState(false)
  useEffect(() => {
    let active = true
    operations.access().then(result => {
      if (active) setAllowed(result.allowed === true)
    }).catch(() => { /* Older API or an account without operator access. */ })
    return () => { active = false }
  }, [])
  return allowed ? <Link className="underline" to="/ops">Operations</Link> : null
}

export default function LoginPage() {
  const { user, loading, logout } = useAuth()
  const canManage = useManageAccess()
  const [error, setError] = useState(false)
  const registerMode = new URLSearchParams(location.search).get('mode') === 'register'
  if (loading) return <p className="actions" role="status">Checking session…</p>
  if (!user) return <Credentials registerMode={registerMode} key={String(registerMode)} />
  return <>
    <h1 className="page-title">Account</h1>
    <section className="split">
      <h2>Signed in</h2>
      <div>
        <p className="lede">{user.displayName}</p>
        <p className="quiet">@{user.username}</p>
        <div className="actions">
          <Link className="primary" to="/activities">Work <Arrow direction="next" /></Link>
          {canManage && <Link className="underline" to="/manage">Manage work</Link>}
          <OperationsLink key={user.id} />
          <button onClick={() => logout().then(() => navigate('/login', true)).catch(() => setError(true))} className="underline">Sign out</button>
        </div>
        {error && <p className="error" role="alert">Couldn’t sign out. Please try again.</p>}
      </div>
    </section>
  </>
}
