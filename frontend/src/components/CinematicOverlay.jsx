export default function CinematicOverlay({ visible, onEnter, isDetecting }) {
  return (
    <div className={`cinematic-overlay ${visible ? '' : 'hide'}`}>
      <div className="cinematic-noise" />

      <div className="cinematic-panel">
        <div className="cinematic-tags">
          <span className="cinematic-tag">TACTICAL GRID</span>
          <span className={`cinematic-tag live ${isDetecting ? 'on' : ''}`}>
            {isDetecting ? 'LIVE DETECTION' : 'SYSTEM ARMED'}
          </span>
        </div>

        <h1 className="cinematic-title">VISIONGUARD</h1>
        <p className="cinematic-sub">Realtime Weapon Threat Intelligence</p>

        <div className="cinematic-lines">
          <span />
          <span />
          <span />
        </div>

        <button className="cinematic-btn" onClick={onEnter}>
          ENTER OPERATION CONSOLE
        </button>
      </div>
    </div>
  )
}
