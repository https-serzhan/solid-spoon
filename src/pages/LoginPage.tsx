import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'

import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useAuth } from '@/hooks/useAuth'

interface LocationState {
  from?: {
    pathname?: string
  }
}

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, signIn } = useAuth()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  const from = (location.state as LocationState | null)?.from?.pathname ?? '/dashboard'

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)
    setErrorMessage('')

    try {
      await signIn(username, password)
      navigate(from, { replace: true })
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to sign in.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-page__toolbar">
        <ThemeToggle />
      </div>

      <div className="login-shell">
        <div className="login-shell__language">
          <button type="button" className="login-shell__language-item">
            KZ
          </button>
          <button type="button" className="login-shell__language-item login-shell__language-item--active">
            EN
          </button>
        </div>

        <div className="login-shell__line" />

        <div className="login-shell__logo">
          <img src="/sdu-logo.png" alt="Portal logo" />
        </div>

        <div className="login-shell__line" />

        <div className="login-card">
          <div className="login-card__header">
            <h1>Student Information System</h1>
            <p>Sign in to continue to the student portal.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <label className="login-form__field">
              <span>Student number</span>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
              />
            </label>

            <label className="login-form__field">
              <span>Password</span>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>

            {errorMessage ? <p className="login-form__error">{errorMessage}</p> : null}

            <button type="submit" className="login-form__submit" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Log in'}
            </button>
          </form>

          <div className="login-card__footer">
            <a href="#access-help">Can&apos;t access my account</a>
          </div>
        </div>

        <div className="login-demo">
          <strong>Demo account</strong>
          <span>230103179 / serzhan2006</span>
          <span>230103180 / dias2006</span>
          <span>Admin: admin / admin123</span>
        </div>
      </div>
    </main>
  )
}
