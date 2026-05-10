import { useState, useEffect } from 'react'
import Modal from '../components/Modal'
import { api } from '../api'

function fmtDate(s) {
  try { return new Date(s).toLocaleString('en-PK', { day:'2-digit', month:'short', year:'2-digit', hour:'2-digit', minute:'2-digit' }) }
  catch { return s }
}
function fmt(sec) {
  if (sec == null) return '--'
  return `${Math.floor(sec/60)}:${String(Math.floor(sec%60)).padStart(2,'0')}`
}

export default function HistoryPage({ toast }) {
  const [sessions, setSessions] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [modal,    setModal]    = useState(null)
  const [modalDets,setModalDets]= useState([])
  const [modalLoad,setModalLoad]= useState(false)

  async function load() {
    setLoading(true)
    try {
      const d = await api.history()
      setSessions(d.sessions || [])
    } catch { toast('Failed to load history') }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function openSession(s) {
    setModal(s); setModalLoad(true); setModalDets([])
    try {
      const d = await api.sessionDets(s.id)
      setModalDets(d.detections || [])
    } catch {}
    setModalLoad(false)
  }

  async function deleteSession(id, e) {
    e.stopPropagation()
    await api.deleteSession(id)
    setSessions(prev => prev.filter(x => x.id !== id))
    toast('Session deleted')
  }

  const chipClass = s => s === 'completed' ? 'chip-done' : s === 'processing' ? 'chip-proc' : s === 'error' ? 'chip-err' : 'chip-pend'
  const emoji     = s => ({ completed:'✓', processing:'⟳', error:'✕', pending:'…' })[s] || '?'

  return (
    <div className="page">
      <div className="pg-hdr">
        <span className="pg-title">Session History</span>
        <button className="ghost-btn" onClick={load}>↻ Refresh</button>
      </div>

      {loading ? (
        <div className="spinner-wrap"><div className="spinner"/></div>
      ) : sessions.length === 0 ? (
        <div className="empty">
          <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
            <circle cx="19" cy="19" r="17" stroke="#3a3a3a" strokeWidth="1.5"/>
            <polyline points="19 11 19 19 23 23" stroke="#3a3a3a" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          No sessions yet
        </div>
      ) : sessions.map(s => (
        <div className="history-card" key={s.id} onClick={() => openSession(s)}>
          <div className="hist-icon">{emoji(s.status)}</div>
          <div className="hist-body">
            <div className="hist-name">{s.video_name}</div>
            <div className="hist-meta">{s.total_detections} detections · {fmtDate(s.created_at)}</div>
          </div>
          <span className={`status-chip ${chipClass(s.status)}`}>{s.status}</span>
          <button className="del-btn" style={{ opacity:1 }} onClick={e => deleteSession(s.id, e)}>🗑</button>
        </div>
      ))}

      <Modal open={!!modal} title={modal?.video_name || ''} onClose={() => setModal(null)}>
        {modal && (
          <>
            <div className="det-grid" style={{ marginBottom: 14 }}>
              <div className="det-cell"><div className="det-cell-lbl">Status</div><div className="det-cell-val">{modal.status}</div></div>
              <div className="det-cell"><div className="det-cell-lbl">Detections</div><div className="det-cell-val">{modal.total_detections}</div></div>
              <div className="det-cell"><div className="det-cell-lbl">Frames</div><div className="det-cell-val">{modal.total_frames}</div></div>
              <div className="det-cell"><div className="det-cell-lbl">Date</div><div className="det-cell-val" style={{fontSize:10}}>{fmtDate(modal.created_at)}</div></div>
            </div>

            <div style={{ fontFamily:'var(--f-mono)', fontSize:10, color:'var(--txt2)', marginBottom:8, letterSpacing:'.1em' }}>
              DETECTIONS ({modalDets.length})
            </div>

            {modalLoad
              ? <div className="spinner-wrap"><div className="spinner"/></div>
              : modalDets.slice(0, 25).map(d => (
                  <div key={d.id} style={{ display:'flex', gap:10, alignItems:'center', padding:'8px 0', borderBottom:'1px solid var(--cb2)' }}>
                    {d.thumbnail && <img style={{ width:44, height:30, borderRadius:4, objectFit:'cover', border:'1px solid var(--cb)', flexShrink:0 }} src={d.thumbnail} onError={e=>e.target.style.display='none'} alt=""/>}
                    <div style={{ flex:1, fontFamily:'var(--f-mono)', fontSize:12 }}>
                      <span style={{ color:'var(--g)' }}>{d.class_name}</span>
                      <span style={{ color:'var(--txt2)' }}> · {fmt(d.timestamp_sec)} · {(d.confidence*100).toFixed(0)}%</span>
                    </div>
                  </div>
                ))
            }
            {modalDets.length > 25 && (
              <p style={{ color:'var(--txt2)', fontSize:11, fontFamily:'var(--f-mono)', paddingTop:10 }}>
                … and {modalDets.length - 25} more
              </p>
            )}
          </>
        )}
      </Modal>
    </div>
  )
}
