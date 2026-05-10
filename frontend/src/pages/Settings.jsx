import { useState, useEffect } from 'react'
import { api } from '../api'

export default function SettingsPage({ toast, onLogout }) {
  const [conf,    setConf]    = useState(.25)
  const [fps,     setFps]     = useState(5)
  const [sound,   setSound]   = useState(true)
  const [model,   setModel]   = useState('Checking…')

  useEffect(() => {
    api.settings()
      .then(d => { setConf(d.confidence); setFps(d.frame_skip); setSound(d.alert_sound) })
      .catch(() => {})
    api.health()
      .then(d => setModel(d.model_loaded ? `Loaded · ${d.model_classes.length} classes: ${d.model_classes.slice(0,4).join(', ')}${d.model_classes.length > 4 ? '…' : ''}` : 'Not found — place best.pt in models/ and restart'))
      .catch(() => setModel('Server offline'))
  }, [])

  async function save() {
    try {
      await api.saveSettings({ confidence: conf, frame_skip: fps, alert_sound: sound })
      toast('Settings saved ✓')
    } catch { toast('Failed to save') }
  }

  async function reloadModel() {
    toast('Reloading model…')
    try {
      const d = await api.reloadModel()
      toast(d.model_loaded ? 'Model loaded ✓' : 'Model not found')
      const h = await api.health()
      setModel(h.model_loaded ? `Loaded · ${h.model_classes.length} classes` : 'Not found')
    } catch { toast('Reload failed') }
  }

  return (
    <div className="page">
      <div className="pg-hdr">
        <span className="pg-title">Settings</span>
      </div>

      {/* Model */}
      <div className="settings-grp">
        <div className="settings-grp-title">Model</div>
        <div className="setting-row">
          <div>
            <div className="setting-lbl">Model Status</div>
            <div className="setting-sub">{model}</div>
          </div>
          <button className="ghost-btn" onClick={reloadModel}>Reload</button>
        </div>
      </div>

      {/* Detection */}
      <div className="settings-grp">
        <div className="settings-grp-title">Detection</div>
        <div className="setting-row">
          <div>
            <div className="setting-lbl">Confidence Threshold</div>
            <div className="setting-sub">Minimum confidence to report</div>
          </div>
          <div className="slider-wrap">
            <input type="range" min=".05" max=".95" step=".05" value={conf}
              onChange={e => setConf(parseFloat(e.target.value))}/>
            <span className="slider-num">{conf.toFixed(2)}</span>
          </div>
        </div>
        <div className="setting-row">
          <div>
            <div className="setting-lbl">FPS Sampled</div>
            <div className="setting-sub">Frames per second to analyse</div>
          </div>
          <div className="slider-wrap">
            <input type="range" min="1" max="25" step="1" value={fps}
              onChange={e => setFps(parseInt(e.target.value))}/>
            <span className="slider-num">{fps}</span>
          </div>
        </div>
      </div>

      {/* Interface */}
      <div className="settings-grp">
        <div className="settings-grp-title">Interface</div>
        <div className="setting-row">
          <div>
            <div className="setting-lbl">Alert Sound</div>
            <div className="setting-sub">Beep when detection found</div>
          </div>
          <label className="toggle">
            <input type="checkbox" checked={sound} onChange={e => setSound(e.target.checked)}/>
            <span className="toggle-bg"/>
          </label>
        </div>
      </div>

      <button className="detect-btn" onClick={save} style={{ marginBottom: 32 }}>
        <span>💾</span>
        <span>Save Settings</span>
      </button>

      <button className="logout-btn" onClick={onLogout}>
        <span style={{ fontSize: 16 }}>↪</span>
        <span>Log Out</span>
      </button>

      {/* About */}
      <div className="settings-grp">
        <div className="settings-grp-title">About</div>
        <div className="about-row">
          <svg width="44" height="44" viewBox="0 0 28 28" fill="none">
            <polygon points="14,2 26,8 26,20 14,26 2,20 2,8" stroke="#ff4a5f" strokeWidth="1.5" fill="none"/>
            <polygon points="14,6 22,10 22,18 14,22 6,18 6,10" stroke="#ff4a5f" strokeWidth="1" fill="#ff4a5f1a"/>
            <circle cx="14" cy="14" r="3" fill="#ff4a5f"/>
          </svg>
          <div>
            <div className="about-title">VisionGuard v1.0</div>
            <div className="about-line">AI-powered threat detection · YOLOv8</div>
            <div className="about-line">React · FastAPI · SQLite · Three.js</div>
          </div>
        </div>
      </div>
    </div>
  )
}
