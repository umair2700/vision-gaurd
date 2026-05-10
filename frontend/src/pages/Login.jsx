import { useState } from 'react'

export default function LoginPage({ onLogin, onRegister }) {
  const [mode, setMode] = useState('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const fn = mode === 'login' ? onLogin : onRegister
      await fn({ username: username.trim(), password })
    } catch (err) {
      setError(err.message || 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-hero">
          <div className="auth-icon" aria-hidden>
            <svg width="36" height="36" viewBox="0 0 28 28" fill="none">
              <circle cx="14" cy="14" r="12" stroke="#ff4a5f" strokeWidth="1.5" fill="rgba(255,74,95,.12)"/>
              <path d="M14 7l7 3v4c0 4.2-3 6.4-7 7-4-0.6-7-2.8-7-7V10l7-3z" stroke="#ff4a5f" strokeWidth="1.2" fill="none"/>
            </svg>
          </div>
          <h1 className="auth-title">VisionGuard</h1>
          <p className="auth-sub">AI-powered weapon detection for enhanced security monitoring</p>
          <div className="auth-badges">
            <span className="auth-badge"><span className="dot blue"/>Real-time Detection</span>
            <span className="auth-badge"><span className="dot red"/>Instant Alerts</span>
            <span className="auth-badge"><span className="dot green"/>Secure</span>
          </div>
        </div>

        <div className="auth-tabs">
          <button
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => setMode('register')}
            type="button"
          >
            Register
          </button>
          <button
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => setMode('login')}
            type="button"
          >
            Sign In
          </button>
        </div>

        <form onSubmit={submit} className="auth-form">
          <label className="auth-label">Username</label>
          <input
            className="auth-input"
            value={username}
            onChange={e => setUsername(e.target.value)}
            minLength={3}
            required
            placeholder="Enter username"
          />

          <label className="auth-label">Password</label>
          <input
            className="auth-input"
            value={password}
            onChange={e => setPassword(e.target.value)}
            type="password"
            minLength={6}
            required
            placeholder="Enter password"
          />

          {error && <p className="auth-error">{error}</p>}

          <button className="auth-submit" disabled={loading} type="submit">
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="auth-foot">Powered by AI • Secure • Reliable</div>
      </div>
    </div>
  )
}
