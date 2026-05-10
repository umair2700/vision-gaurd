import { useEffect, useState } from 'react'
import { api } from '../api'

export default function Topbar({ user, status, soundOn, onToggleSound, onLogout }) {
  const [model, setModel] = useState({ loaded: false, text: 'Checking…' })

  useEffect(() => {
    api.health()
      .then(d => setModel({
        loaded: d.model_loaded,
        text: d.model_loaded ? `YOLOv8 · ${d.model_classes.length} cls` : 'No Model'
      }))
      .catch(() => setModel({ loaded: false, text: 'Offline' }))
  }, [])

  const dotCls = status === 'Analysing' ? 'active'
               : status === 'Completed' ? 'done'
               : status === 'Error'     ? 'error' : ''

  return (
    <header className="topbar">
      <div className="topbar-logo">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <polygon points="14,2 26,8 26,20 14,26 2,20 2,8" stroke="#ff4a5f" strokeWidth="1.5" fill="none"/>
          <polygon points="14,6 22,10 22,18 14,22 6,18 6,10" stroke="#ff4a5f" strokeWidth="1" fill="#ff4a5f1a"/>
          <circle cx="14" cy="14" r="3" fill="#ff4a5f"/>
        </svg>
        <span className="topbar-logo-text">Vision<span>Guard</span></span>
      </div>

      <div className="status-pill">
        <span className={`status-dot ${dotCls}`}/>
        <span>{status}</span>
      </div>

      <div className="topbar-right">
        <div className="model-tag">
          <span className={`model-dot ${model.loaded ? 'ok' : 'error'}`}/>
          <span>{model.text}</span>
        </div>
        <div className="model-tag user-tag">
          <span>@{user?.username || 'user'}</span>
        </div>
        <button className="icon-btn" onClick={onToggleSound} title="Toggle Sound">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
            {soundOn && <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>}
          </svg>
        </button>
      </div>
    </header>
  )
}
