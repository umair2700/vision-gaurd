export default function StartupPage({ onGetStarted, onSignIn }) {
  return (
    <div className="startup-shell">
      <div className="startup-card">
        <div className="startup-icon" aria-hidden>
          <svg width="42" height="42" viewBox="0 0 28 28" fill="none">
            <circle cx="14" cy="14" r="12" stroke="#ff4a5f" strokeWidth="1.5" fill="rgba(255,74,95,.12)"/>
            <path d="M14 7l7 3v4c0 4.2-3 6.4-7 7-4-0.6-7-2.8-7-7V10l7-3z" stroke="#ff4a5f" strokeWidth="1.2" fill="none"/>
          </svg>
        </div>

        <h1 className="startup-title">VisionGuard</h1>
        <p className="startup-sub">AI-powered weapon detection for enhanced security monitoring</p>

        <div className="startup-badges">
          <span className="startup-badge"><span className="dot blue"/>Real-time Detection</span>
          <span className="startup-badge"><span className="dot red"/>Instant Alerts</span>
          <span className="startup-badge"><span className="dot green"/>Secure</span>
        </div>

        <button className="startup-primary" onClick={onGetStarted}>Get Started</button>
        <button className="startup-secondary" onClick={onSignIn}>Sign In</button>

        <div className="startup-foot">Powered by AI • Secure • Reliable</div>
      </div>
    </div>
  )
}
