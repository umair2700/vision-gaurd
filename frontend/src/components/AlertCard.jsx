import { api } from '../api'

function confClass(c) {
  return c >= .75 ? 'conf-high' : c >= .5 ? 'conf-med' : 'conf-low'
}
function fmt(sec) {
  if (sec == null) return '--'
  return `${Math.floor(sec/60)}:${String(Math.floor(sec%60)).padStart(2,'0')}`
}

export default function AlertCard({ det, onDelete, onClick, showSource }) {
  const conf = det.confidence
  const baseThumb = det.thumbnail ? api.absUrl(det.thumbnail) : ''
  const thumbUrl = det.thumbnail
    ? `${baseThumb}${baseThumb.includes('?') ? '&' : '?'}token=${encodeURIComponent(api.getToken() || '')}`
    : ''

  async function handleDelete(e) {
    e.stopPropagation()
    await api.deleteAlert(det.id)
    onDelete?.(det.id)
  }

  return (
    <div className="alert-card" onClick={() => onClick?.(det)}>
      {det.thumbnail
        ? <img className="alert-thumb" src={thumbUrl} alt="" onError={e => e.target.style.display='none'}/>
        : <div className="alert-thumb-ph">🔍</div>
      }
      <div className="alert-info">
        <div className="alert-cls">{det.class_name}</div>
        <div className="alert-meta">
          {showSource ? `${det.video_name} · ` : `Frame ${det.frame_number} · `}{fmt(det.timestamp_sec)}
        </div>
      </div>
      <span className={`conf-badge ${confClass(conf)}`}>{(conf*100).toFixed(0)}%</span>
      <button className="del-btn" onClick={handleDelete}>✕</button>
    </div>
  )
}
