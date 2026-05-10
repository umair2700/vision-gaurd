import { useState, useEffect } from 'react'
import AlertCard from '../components/AlertCard'
import Modal from '../components/Modal'
import { api } from '../api'

function fmt(sec) {
  if (sec == null) return '--'
  return `${Math.floor(sec/60)}:${String(Math.floor(sec%60)).padStart(2,'0')}`
}
function fmtDate(s) {
  try { return new Date(s).toLocaleString('en-PK', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' }) }
  catch { return s }
}

export default function AlertsPage({ toast }) {
  const [all,     setAll]     = useState([])
  const [loading, setLoading] = useState(true)
  const [query,   setQuery]   = useState('')
  const [modal,   setModal]   = useState(null)

  async function load() {
    setLoading(true)
    try {
      const d = await api.alerts()
      setAll(d.alerts || [])
    } catch { toast('Failed to load alerts') }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function clearAll() {
    if (!confirm('Delete all alerts?')) return
    await Promise.all(all.map(a => api.deleteAlert(a.id)))
    setAll([]); toast('All alerts cleared')
  }

  const filtered = query
    ? all.filter(a => a.class_name.toLowerCase().includes(query.toLowerCase()))
    : all

  const confClass = c => c >= .75 ? 'conf-high' : c >= .5 ? 'conf-med' : 'conf-low'

  return (
    <div className="page">
      <div className="pg-hdr">
        <span className="pg-title">All Alerts</span>
        <button className="ghost-btn" onClick={load}>↻ Refresh</button>
      </div>

      <div className="filter-row">
        <input className="search-bar" placeholder="Filter by class…"
          value={query} onChange={e => setQuery(e.target.value)}/>
        <button className="ghost-btn danger" onClick={clearAll}>Clear All</button>
      </div>

      {loading ? (
        <div className="spinner-wrap"><div className="spinner"/></div>
      ) : filtered.length === 0 ? (
        <div className="empty">
          <svg width="38" height="38" viewBox="0 0 38 38" fill="none">
            <circle cx="19" cy="19" r="17" stroke="#3a3a3a" strokeWidth="1.5"/>
            <path d="M19 11v10M19 25v2" stroke="#3a3a3a" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          {all.length === 0 ? 'No alerts saved yet' : 'No results match your filter'}
        </div>
      ) : filtered.map(a => (
        <div key={a.id} style={{ marginBottom: 8 }}>
          <AlertCard
            det={a}
            showSource
            onDelete={id => setAll(prev => prev.filter(x => x.id !== id))}
            onClick={() => setModal(a)}
          />
        </div>
      ))}

      <Modal open={!!modal} title={`Detection: ${modal?.class_name || ''}`} onClose={() => setModal(null)}>
        {modal && (
          <>
            {modal.thumbnail && (
              <img className="det-thumb" src={modal.thumbnail} alt="detection"
                onError={e => e.target.style.display='none'}/>
            )}
            <div className="det-grid">
              <div className="det-cell">
                <div className="det-cell-lbl">Class</div>
                <div className="det-cell-val">{modal.class_name}</div>
              </div>
              <div className="det-cell">
                <div className="det-cell-lbl">Confidence</div>
                <div className={`det-cell-val ${confClass(modal.confidence)}`}>
                  {(modal.confidence*100).toFixed(1)}%
                </div>
              </div>
              <div className="det-cell">
                <div className="det-cell-lbl">Frame</div>
                <div className="det-cell-val">{modal.frame_number}</div>
              </div>
              <div className="det-cell">
                <div className="det-cell-lbl">Timestamp</div>
                <div className="det-cell-val">{fmt(modal.timestamp_sec)}</div>
              </div>
              <div className="det-cell">
                <div className="det-cell-lbl">Source</div>
                <div className="det-cell-val" style={{ fontSize:11 }}>{modal.video_name}</div>
              </div>
              <div className="det-cell">
                <div className="det-cell-lbl">Date</div>
                <div className="det-cell-val" style={{ fontSize:11 }}>{fmtDate(modal.created_at)}</div>
              </div>
            </div>
          </>
        )}
      </Modal>
    </div>
  )
}
