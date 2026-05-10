import { useMemo, useState } from 'react'

export default function OnboardingPage({ onFinish }) {
  const steps = useMemo(() => ([
    {
      title: 'Welcome to VisionGuard',
      body: 'AI-powered weapon detection system for enhanced security monitoring.',
      icon: (
        <svg width="34" height="34" viewBox="0 0 28 28" fill="none">
          <circle cx="14" cy="14" r="12" stroke="#ff4a5f" strokeWidth="1.5" fill="rgba(255,74,95,.12)"/>
          <path d="M14 7l7 3v4c0 4.2-3 6.4-7 7-4-0.6-7-2.8-7-7V10l7-3z" stroke="#ff4a5f" strokeWidth="1.2" fill="none"/>
        </svg>
      ),
    },
    {
      title: 'Real-Time Detection',
      body: 'Our AI analyzes camera feeds in real-time to detect potential threats instantly.',
      icon: (
        <svg width="34" height="34" viewBox="0 0 28 28" fill="none">
          <circle cx="14" cy="14" r="12" stroke="#ff4a5f" strokeWidth="1.5" fill="rgba(255,74,95,.12)"/>
          <rect x="8" y="10" width="12" height="8" rx="2" stroke="#ff4a5f" strokeWidth="1.2"/>
          <circle cx="14" cy="14" r="2" fill="#ff4a5f"/>
        </svg>
      ),
    },
    {
      title: 'Instant Alerts',
      body: 'Get immediate notifications when weapons are detected with confidence scores.',
      icon: (
        <svg width="34" height="34" viewBox="0 0 28 28" fill="none">
          <circle cx="14" cy="14" r="12" stroke="#ff4a5f" strokeWidth="1.5" fill="rgba(255,74,95,.12)"/>
          <path d="M9 16c0-3 2-5 5-5s5 2 5 5l1.5 2.5H7.5L9 16z" stroke="#ff4a5f" strokeWidth="1.2" fill="none"/>
          <circle cx="14" cy="20" r="1" fill="#ff4a5f"/>
        </svg>
      ),
    },
    {
      title: 'Privacy & Permissions',
      body: 'We need camera access to detect threats. Your privacy and data security are our priority.',
      icon: (
        <svg width="34" height="34" viewBox="0 0 28 28" fill="none">
          <circle cx="14" cy="14" r="12" stroke="#ff4a5f" strokeWidth="1.5" fill="rgba(255,74,95,.12)"/>
          <rect x="9" y="13" width="10" height="7" rx="1.8" stroke="#ff4a5f" strokeWidth="1.2"/>
          <path d="M11 13v-2.2a3 3 0 1 1 6 0V13" stroke="#ff4a5f" strokeWidth="1.2"/>
        </svg>
      ),
    },
  ]), [])

  const [idx, setIdx] = useState(0)
  const total = steps.length
  const step = steps[idx]

  const isLast = idx === total - 1

  return (
    <div className="onboard-shell">
      <div className="onboard-card">
        <div className="onboard-icon" aria-hidden>{step.icon}</div>
        <h2 className="onboard-title">{step.title}</h2>
        <p className="onboard-sub">{step.body}</p>

        <div className="onboard-dots" aria-label={`Step ${idx + 1} of ${total}`}>
          {steps.map((_, i) => (
            <span key={i} className={`dot ${i === idx ? 'active' : ''}`} />
          ))}
        </div>

        <button
          className="onboard-primary"
          onClick={() => (isLast ? onFinish() : setIdx(i => Math.min(i + 1, total - 1)))}
        >
          {isLast ? 'Get Started' : 'Next'}
        </button>
        {!isLast && (
          <button className="onboard-secondary" onClick={onFinish}>Skip</button>
        )}
      </div>
    </div>
  )
}
