import { useState, useRef, useCallback, useEffect } from 'react'
import AlertCard from '../components/AlertCard'
import { api } from '../api'

function fmt(sec) {
  if (sec == null) return '--'
  return `${Math.floor(sec/60)}:${String(Math.floor(sec%60)).padStart(2,'0')}`
}

export default function Dashboard({ onDetCountChange, toast, soundOn }) {
  const [file,     setFile]     = useState(null)
  const [fileUrl,  setFileUrl]  = useState('')
  const [btnState, setBtnState] = useState('idle')   // idle|uploading|processing|done
  const [status,   setStatus]   = useState('Idle')
  const [progress, setProgress] = useState(0)
  const [showProg, setShowProg] = useState(false)
  const [progLbl,  setProgLbl]  = useState('')
  const [alerts,   setAlerts]   = useState([])
  const [classes,  setClasses]  = useState([])
  const [stats,    setStats]    = useState({ sessions: 0, detections: 0 })
  const [drag,     setDrag]     = useState(false)

  const inputRef  = useRef()
  const pollRef   = useRef()
  const audioCtx  = useRef()

  // Load stats on mount
  useEffect(() => {
    api.stats().then(d => setStats({ sessions: d.total_sessions, detections: d.total_detections })).catch(() => {})
  }, [])

  function beep() {
    if (!soundOn) return
    try {
      if (!audioCtx.current) audioCtx.current = new (window.AudioContext || window.webkitAudioContext)()
      const o = audioCtx.current.createOscillator()
      const g = audioCtx.current.createGain()
      o.connect(g); g.connect(audioCtx.current.destination)
      o.frequency.setValueAtTime(900, audioCtx.current.currentTime)
      o.frequency.exponentialRampToValueAtTime(440, audioCtx.current.currentTime + .12)
      g.gain.setValueAtTime(.12, audioCtx.current.currentTime)
      g.gain.exponentialRampToValueAtTime(.001, audioCtx.current.currentTime + .2)
      o.start(); o.stop(audioCtx.current.currentTime + .2)
    } catch {}
  }

  function applyFile(f) {
    if (!f || !f.type.startsWith('video/')) { toast('Please select a video file'); return }
    setFile(f)
    setFileUrl(URL.createObjectURL(f))
    setAlerts([])
    setClasses([])
    setProgress(0)
    setShowProg(false)
    setStatus('Ready')
    setBtnState('idle')
    onDetCountChange(0)
  }

  function clearFile(e) {
    e?.stopPropagation()
    setFile(null); setFileUrl('')
    setAlerts([]); setClasses([])
    setStatus('Idle')
    setBtnState('idle')
    setShowProg(false)
    onDetCountChange(0)
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }
  }

  async function startDetection() {
    if (!file)           { toast('Upload a video first'); return }
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }

    setAlerts([]); setClasses([])
    setBtnState('uploading')
    setStatus('Uploading')
    setShowProg(true); setProgLbl('Uploading video…')
    setProgress(5)
    if (window.__vg_detecting) window.__vg_detecting(true)

    try {
      const up = await api.upload(file)
      setProgress(35); setProgLbl('Starting analysis…')

      const det = await api.startDetection({ video_path: up.path, filename: up.filename })
      const sid = det.session_id

      setBtnState('processing')
      setStatus('Analysing')
      setProgress(40)

      let lastCount = 0, dots = 0, pollFailures = 0, inFlight = false

      pollRef.current = setInterval(async () => {
        if (inFlight) return
        inFlight = true
        try {
          const s  = await api.sessionStatus(sid)
          const dr = await api.sessionDets(sid)
          const ds = dr.detections || []
          pollFailures = 0

          dots = (dots + 1) % 4
          setProgLbl(`Processing${'.'.repeat(dots + 1)}`)
          setProgress(p => Math.min(p + 2, 88))

          if (ds.length > lastCount) {
            const newOnes = ds.slice(lastCount)
            setAlerts(prev => [...newOnes.reverse(), ...prev])
            lastCount = ds.length
            onDetCountChange(ds.length)
            if (window.__vg_alert) window.__vg_alert()
            beep()
          }

          if (s.status === 'completed') {
            clearInterval(pollRef.current); pollRef.current = null
            setProgress(100)
            setTimeout(() => setShowProg(false), 700)
            setStatus('Completed')
            setBtnState('done')
            onDetCountChange(s.total_detections)
            if (window.__vg_detecting) window.__vg_detecting(false)
            toast(`✓ Done — ${s.total_detections} detection(s)`)
            // Build class chart
            const counts = {}
            ds.forEach(d => { counts[d.class_name] = (counts[d.class_name]||0)+1 })
            setClasses(Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,6))
            api.stats().then(d => setStats({ sessions: d.total_sessions, detections: d.total_detections }))
          }

          if (s.status === 'error') {
            clearInterval(pollRef.current); pollRef.current = null
            setShowProg(false); setStatus('Error'); setBtnState('idle')
            if (window.__vg_detecting) window.__vg_detecting(false)
            toast('Detection failed — check model')
          }
        } catch (err) {
          pollFailures += 1
          const msg = err?.message || 'Polling failed'
          const fatal = msg.includes('Not found') || msg.includes('401') || msg.includes('403')
          if (fatal || pollFailures >= 3) {
            clearInterval(pollRef.current); pollRef.current = null
            setShowProg(false); setStatus('Error'); setBtnState('idle')
            if (window.__vg_detecting) window.__vg_detecting(false)
            toast(`Detection stopped: ${msg}`)
          }
        } finally {
          inFlight = false
        }
      }, 1600)

    } catch (err) {
      setShowProg(false); setStatus('Error'); setBtnState('idle')
      if (window.__vg_detecting) window.__vg_detecting(false)
      toast(`Error: ${err.message}`)
    }
  }

  const maxCls = classes[0]?.[1] || 1

  const btnLabel  = { idle: 'Start Detection', uploading: 'Uploading…', processing: 'Analysing…', done: 'Run Again' }
  const btnIcon   = { idle: '▶', uploading: '↑', processing: '⟳', done: '▶' }
  const isWorking = btnState === 'uploading' || btnState === 'processing'

  return (
    <div className="page">
      <div className="hero-window">
        <div className="hero-window-hdr">
          <span className="hero-chip">TACTICAL OVERWATCH</span>
          <span className={`hero-status ${isWorking ? 'hot' : ''}`}>{isWorking ? 'LIVE SCAN' : 'ARMED STANDBY'}</span>
        </div>
        <h2 className="hero-title">Threat Detection Core</h2>
        <p className="hero-sub">Realtime weapon signature tracking with cinematic motion lock.</p>
      </div>

      {/* Upload Zone */}
      <div
        className={`upload-zone ${drag ? 'drag-over' : ''}`}
        onClick={() => !file && inputRef.current.click()}
        onDragOver={e => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); applyFile(e.dataTransfer.files[0]) }}
        style={{ cursor: file ? 'default' : 'pointer' }}
      >
        <input ref={inputRef} type="file" accept="video/*" style={{ display:'none' }}
          onChange={e => applyFile(e.target.files[0])} />

        {!file ? (
          <div className="upload-idle">
            <div className="upload-icon-ring">
              <svg className="upload-icon-svg" width="40" height="40" viewBox="0 0 40 40" fill="none">
                <rect x="3" y="24" width="34" height="12" rx="3" stroke="#ff7a8b" strokeWidth="1.5" fill="none"/>
                <path d="M20 22V8" stroke="#ff4a5f" strokeWidth="2" strokeLinecap="round"/>
                <path d="M13 15L20 8L27 15" stroke="#ff4a5f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <circle cx="32" cy="30" r="2" fill="#ff4a5f" opacity=".65"/>
              </svg>
            </div>
            <p className="upload-txt-primary">Drop video or tap to upload</p>
            <p className="upload-txt-sub">MP4 · AVI · MOV · MKV · WebM</p>
          </div>
        ) : (
          <div className="preview-wrap">
            <video src={fileUrl} muted playsInline style={{ width:'100%', height:210, objectFit:'cover', borderRadius:12, display:'block' }}/>
            <div className="preview-overlay">
              <span className="preview-badge">
                {file.name} · {(file.size/1048576).toFixed(1)} MB
              </span>
              <button className="preview-change" onClick={clearFile}>✕ Change</button>
            </div>
          </div>
        )}
      </div>

      {/* Progress */}
      {showProg && (
        <div className="progress-bar-wrap">
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }}>
              <div className="progress-shimmer"/>
            </div>
          </div>
          <span className="progress-lbl">{progLbl}</span>
        </div>
      )}

      {/* Detect Button */}
      <button className="detect-btn" disabled={isWorking} onClick={startDetection}>
        <span className="detect-icon">{btnIcon[btnState]}</span>
        <span>{btnLabel[btnState]}</span>
      </button>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-lbl">Detections</span>
          <span className="stat-val">{alerts.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-lbl">Status</span>
          <span className="stat-val sm">{status}</span>
        </div>
        <div className="stat-card">
          <span className="stat-lbl">Sessions</span>
          <span className="stat-val">{stats.sessions}</span>
        </div>
      </div>

      {/* Live Alerts */}
      <div className="alerts-panel">
        <div className="panel-hdr">
          <span className="panel-title">Live Detections</span>
          <span className="count-badge">{alerts.length}</span>
        </div>
        <div className="alerts-scroll">
          {alerts.length === 0 ? (
            <div className="empty">
              <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
                <circle cx="19" cy="19" r="17" stroke="#3a3a3a" strokeWidth="1.5"/>
                <path d="M19 11v10M19 25v2" stroke="#3a3a3a" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              No detections yet — run analysis
            </div>
          ) : alerts.map(a => (
            <AlertCard key={a.id} det={a} onDelete={id => setAlerts(prev => prev.filter(x => x.id !== id))} />
          ))}
        </div>
      </div>

      {/* Class Chart */}
      {classes.length > 0 && (
        <div className="chart-wrap">
          <span className="panel-title">Detection Breakdown</span>
          <div className="chart-bars">
            {classes.map(([cls, cnt]) => (
              <div className="chart-row" key={cls}>
                <div className="chart-row-lbl"><span>{cls}</span><span>{cnt}</span></div>
                <div className="chart-track">
                  <div className="chart-fill" style={{ width: `${(cnt/maxCls)*100}%` }}/>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
