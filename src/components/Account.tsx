import { useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../lib/supabase.ts'
import { useAuth } from '../store/authStore.ts'

export function Account() {
  const { user, error, syncing, signIn, signUp, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [mode, setMode] = useState<'in' | 'up'>('in')
  if (!supabase) return null
  if (user) {
    return (
      <div className="account">
        <small>{syncing ? 'Syncing…' : '☁️ Saved'} · {user.email}</small>
        <button className="btn small" onClick={signOut}>Sign out</button>
      </div>
    )
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    await (mode === 'in' ? signIn : signUp)(email, pw)
    if (!useAuth.getState().error) setOpen(false)
  }
  return (
    <>
      <button className="btn small" onClick={() => setOpen(true)}>Sign in</button>
      {open && createPortal(
        <div className="overlay" onClick={() => setOpen(false)}>
          <form className="endcard" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
            <h2>{mode === 'in' ? 'Sign in' : 'Create account'}</h2>
            <p className="muted">Your collection and coins are saved to the cloud.</p>
            <div className="formcol">
              <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <input type="password" required minLength={6} placeholder="Password (6+ characters)" value={pw} onChange={(e) => setPw(e.target.value)} />
            </div>
            {error && <p className="warn">{error}</p>}
            <div className="row">
              <button className="btn primary" type="submit">{mode === 'in' ? 'Sign in' : 'Sign up'}</button>
              <button className="btn" type="button" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
                {mode === 'in' ? 'Need an account?' : 'Have an account?'}
              </button>
            </div>
          </form>
        </div>,
        document.body,
      )}
    </>
  )
}
