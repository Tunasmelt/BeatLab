import { useRef, useState, useEffect } from 'react'
import { useSequencerStore } from '../state/useSequencerStore'
import { KITS } from '../model/kits'

const MAX_TAP_TIMES = 4
const TAP_RESET_MS  = 2000   // clear tap history if gap > 2s

export default function TransportBar() {
  const bpm         = useSequencerStore(s => s.bpm)
  const swing       = useSequencerStore(s => s.swing)
  const isPlaying   = useSequencerStore(s => s.isPlaying)
  const currentKitId = useSequencerStore(s => s.currentKitId)
  const isLoading   = useSequencerStore(s => s.isLoading)
  const togglePlay  = useSequencerStore(s => s.togglePlay)
  const setBpm      = useSequencerStore(s => s.setBpm)
  const setSwing    = useSequencerStore(s => s.setSwing)
  const loadKit     = useSequencerStore(s => s.loadKit)

  // ── TAP tempo ──────────────────────────────────────────
  const tapTimesRef   = useRef<number[]>([])
  const tapTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleTap = () => {
    const now = performance.now()
    const times = tapTimesRef.current

    if (times.length > 0 && now - times[times.length - 1] > TAP_RESET_MS) {
      tapTimesRef.current = []
    }

    tapTimesRef.current = [...tapTimesRef.current, now].slice(-MAX_TAP_TIMES)

    if (tapTimesRef.current.length >= 2) {
      const intervals: number[] = []
      for (let i = 1; i < tapTimesRef.current.length; i++) {
        intervals.push(tapTimesRef.current[i] - tapTimesRef.current[i - 1])
      }
      const avg = intervals.reduce((a, b) => a + b) / intervals.length
      setBpm(Math.round(60000 / avg))
    }

    if (tapTimeoutRef.current) clearTimeout(tapTimeoutRef.current)
    tapTimeoutRef.current = setTimeout(() => {
      tapTimesRef.current = []
    }, TAP_RESET_MS)
  }

  // ── Swing drag ─────────────────────────────────────────
  const swingTrackRef = useRef<HTMLDivElement>(null)

  const handleSwingDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    applySwing(e)
  }

  const handleSwingMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons === 0) return
    applySwing(e)
  }

  const applySwing = (e: React.PointerEvent) => {
    const el = swingTrackRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    setSwing(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)))
  }

  // ── Kit dropdown ───────────────────────────────────────
  const kitIndex  = KITS.findIndex(k => k.id === currentKitId)
  const activeKit = KITS[kitIndex] ?? KITS[0]

  const [kitOpen, setKitOpen] = useState(false)
  const kitRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!kitOpen) return
    const close = (e: MouseEvent) => {
      if (!kitRef.current?.contains(e.target as Node)) setKitOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [kitOpen])

  return (
    <div className="transport-bar">
      <span className="transport-wordmark">BEATLAB</span>

      {/* ── BPM ──────────────────────────────────────────── */}
      <div className="bpm-block">
        <button
          className="bpm-btn"
          onClick={() => setBpm(bpm - 1)}
          aria-label="BPM down"
        >
          −
        </button>

        <div className="bpm-well">
          <span className="bpm-readout">{bpm}</span>
          <span className="bpm-label">BPM</span>
        </div>

        <button
          className="bpm-btn"
          onClick={() => setBpm(bpm + 1)}
          aria-label="BPM up"
        >
          +
        </button>

        <button className="tap-btn" onClick={handleTap} aria-label="Tap tempo">
          TAP
        </button>
      </div>

      {/* ── Play / Stop ──────────────────────────────────── */}
      <button
        className={`play-btn ${isPlaying ? 'play-btn--playing' : 'play-btn--stopped'}`}
        onClick={(e) => { e.stopPropagation(); void togglePlay() }}
        disabled={isLoading}
        aria-label={isPlaying ? 'Stop' : 'Play'}
      >
        {isPlaying ? '■ STOP' : '▶ PLAY'}
      </button>

      {/* ── Swing ────────────────────────────────────────── */}
      <div className="swing-control">
        <span className="swing-label">SWING</span>
        <div className="swing-row">
          <div
            ref={swingTrackRef}
            className="swing-track"
            onPointerDown={handleSwingDown}
            onPointerMove={handleSwingMove}
          >
            <div
              className="swing-thumb"
              style={{ left: `${swing * 100}%` }}
              onDoubleClick={() => setSwing(0)}
              title="Double-click to reset swing to 0"
            />
          </div>
          <span className="swing-value">{Math.round(swing * 100)}</span>
        </div>
      </div>

      {/* ── Kit selector ─────────────────────────────────── */}
      <div ref={kitRef} className="kit-selector" style={{ position: 'relative', marginLeft: 'auto' }}>
        {/* Trigger row */}
        <div
          className="kit-name-row"
          role="button"
          aria-label="Select kit"
          onClick={() => setKitOpen(o => !o)}
          style={{ cursor: 'pointer' }}
        >
          <span
            className="kit-indicator"
            style={{ background: activeKit.color, opacity: 1 }}
          />
          <span className="kit-name">{activeKit.name}</span>
          <span className="kit-chevron" style={{ transform: kitOpen ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}>▶</span>
        </div>

        {/* Colored square indicators */}
        <div className="kit-indicators">
          {KITS.map(kit => (
            <div
              key={kit.id}
              className="kit-indicator"
              style={{
                background: kit.color,
                opacity: kit.id === currentKitId ? 1 : 0.3,
                cursor: 'pointer',
              }}
              onClick={() => { if (kit.id !== currentKitId) { void loadKit(kit.id) } }}
            />
          ))}
        </div>

        {/* Dropdown */}
        {kitOpen && (
          <div style={{
            position: 'absolute', bottom: '100%', right: 0, marginBottom: '4px',
            width: '192px',
            background: 'var(--surface-panel)',
            border: '1px solid var(--border-hairline)',
            zIndex: 100,
            display: 'flex', flexDirection: 'column',
          }}>
            {KITS.map(kit => {
              const isActive = kit.id === currentKitId
              return (
                <div
                  key={kit.id}
                  role="button"
                  onClick={() => { void loadKit(kit.id); setKitOpen(false) }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '7px 10px',
                    background: isActive ? 'var(--surface-well)' : 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{
                    width: '10px', height: '10px', flexShrink: 0,
                    clipPath: 'var(--cut)',
                    background: kit.color,
                  }} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                    <span style={{
                      fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
                      fontSize: '10px', letterSpacing: '.06em',
                      color: isActive ? 'var(--accent-primary)' : 'var(--text-display)',
                      lineHeight: 1,
                    }}>
                      {kit.name}
                    </span>
                    <span style={{
                      fontFamily: 'var(--font-mono)', fontSize: '8px',
                      color: 'var(--text-muted)', lineHeight: 1,
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>
                      {kit.descriptor}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
