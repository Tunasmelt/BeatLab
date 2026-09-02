import { useState, useRef, useEffect } from 'react'
import { useAudioInit } from '../hooks/useAudioInit'
import { useSequencerStore } from '../state/useSequencerStore'
import { exportToFile, encodeToUrl } from '../lib/storage'
import { downloadWav } from '../audio/WavExport'
import { engine } from '../audio/AudioEngine'
import { KITS } from '../model/kits'
import type { ProjectState } from '../model/types'
import App from '../components/App'
import '../styles/workspace.css'

// No longer needed — kit selector uses KITS directly with color squares

export default function WorkspacePage() {
  useAudioInit()

  const {
    bpm, swing, pattern, patterns, currentPatternId, arrangement,
    currentKitId, resetPattern, loadKit, isSongMode, isPlaying, playingSlotIndex,
    selectPattern, addPattern, deletePattern,
    addToArrangement, removeFromArrangement, moveArrangementSlot, toggleSongMode,
  } = useSequencerStore()

  const [projectName, setProjectName]     = useState('Untitled Beat')
  const [isEditingName, setIsEditingName] = useState(false)
  const [showDot, setShowDot]             = useState(false)
  const [copyFlash, setCopyFlash]         = useState(false)
  const [isExporting, setIsExporting]     = useState(false)
  const [dragSlot, setDragSlot]           = useState<number | null>(null)
  const nameInputRef    = useRef<HTMLInputElement>(null)
  const isFirstRender   = useRef(true)

  // Flash the unsaved dot for 500ms after any pattern/bpm/swing edit.
  // Skip the initial render (the dot would flash on every page load otherwise).
  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return }
    setShowDot(true)
    const t = setTimeout(() => setShowDot(false), 500)
    return () => clearTimeout(t)
  }, [pattern, bpm, swing])

  // ── Helpers ────────────────────────────────────────────────

  function buildProjectState(): ProjectState {
    return { bpm, swing, patterns, currentPatternId, arrangement }
  }

  async function handleExportWav() {
    if (isExporting) return
    setIsExporting(true)
    try {
      const wav = isSongMode && arrangement.length > 0
        ? await engine.renderSongToWav(patterns, arrangement)
        : await engine.renderToWav(2)
      if (wav) downloadWav(wav, projectName || 'beat')
    } catch (err) {
      console.error('[Export] WAV render failed:', err)
    } finally {
      setIsExporting(false)
    }
  }

  function handleExportJson() {
    exportToFile(buildProjectState())
  }

  function handleShare() {
    const url = encodeToUrl(buildProjectState())
    navigator.clipboard.writeText(url).then(() => {
      setCopyFlash(true)
      setTimeout(() => setCopyFlash(false), 1500)
    }).catch(err => console.warn('[Share] clipboard write failed:', err))
  }

  function handleNewBeat() {
    resetPattern()
    setProjectName('Untitled Beat')
  }

  function startNameEdit() {
    setIsEditingName(true)
    requestAnimationFrame(() => nameInputRef.current?.select())
  }

  function commitNameEdit() {
    setProjectName(prev => prev.trim() || 'Untitled Beat')
    setIsEditingName(false)
  }

  // ── Render ─────────────────────────────────────────────────

  return (
    <div style={{
      width: '100vw', height: '100vh', overflow: 'hidden',
      background: 'var(--surface-app)',
      display: 'flex', flexDirection: 'column',
      fontFamily: 'var(--font-ui)', WebkitFontSmoothing: 'antialiased',
    }}>

      {/* ══ APP BAR · 40px ═══════════════════════════════════ */}
      <div style={{
        height: '40px', flexShrink: 0, zIndex: 20,
        background: 'var(--surface-well)',
        borderBottom: '1px solid var(--border-hairline)',
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', padding: '0 16px',
      }}>

        {/* LEFT — wordmark · separator · project name · unsaved dot */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{
            fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
            fontSize: '11px', letterSpacing: '.2em', color: 'var(--accent-primary)',
            whiteSpace: 'nowrap',
          }}>
            BEATLAB
          </span>

          <span style={{ width: '1px', height: '16px', background: 'var(--border-hairline)', flexShrink: 0 }} />

          {isEditingName ? (
            <input
              ref={nameInputRef}
              className="ws-name-input"
              value={projectName}
              onChange={e => setProjectName(e.target.value)}
              onBlur={commitNameEdit}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === 'Escape') commitNameEdit()
              }}
              autoFocus
            />
          ) : (
            <span
              onClick={startNameEdit}
              style={{
                fontFamily: 'var(--font-ui)', fontSize: '12px', color: 'var(--text-label)',
                borderBottom: '1px dotted var(--border-hairline)',
                paddingBottom: '1px', cursor: 'text', whiteSpace: 'nowrap',
              }}
            >
              {projectName}
            </span>
          )}

          {/* Saving indicator dot — flashes for 500ms after each edit */}
          {showDot && (
            <span className="ws-dot" style={{
              position: 'relative',
              width: '4px', height: '4px',
              background: 'var(--accent-active)',
              boxShadow: '0 0 5px rgba(255,160,30,.85)', flexShrink: 0,
            }} />
          )}
        </div>

        {/* RIGHT — save status · export · share · separator · new beat */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '9px',
            letterSpacing: '.18em', color: 'var(--text-muted)', whiteSpace: 'nowrap',
          }}>
            SAVED JUST NOW
          </span>

          {/* Export WAV ↓ */}
          <div
            role="button"
            onClick={() => { void handleExportWav() }}
            title="Export WAV"
            style={{
              position: 'relative', width: '28px', height: '28px',
              background: isExporting ? 'var(--accent-muted)' : 'var(--surface-well)',
              border: '1px solid var(--border-hairline)',
              clipPath: 'var(--cut)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: isExporting ? 'wait' : 'pointer',
              opacity: isExporting ? 0.7 : 1,
            }}
          >
            <span style={{ fontSize: '11px', color: 'var(--text-label)', lineHeight: 1, fontFamily: 'var(--font-mono)', letterSpacing: '-.02em' }}>
              {isExporting ? '…' : 'WAV'}
            </span>
            <span className="ws-dot" style={{ top: '2px', right: '2px', width: '4px', height: '4px', background: 'var(--border-hairline)' }} />
          </div>

          {/* Export JSON {} */}
          <div
            role="button"
            onClick={handleExportJson}
            title="Save project file (.beat.json)"
            style={{
              position: 'relative', width: '28px', height: '28px',
              background: 'var(--surface-well)',
              border: '1px solid var(--border-hairline)',
              clipPath: 'var(--cut)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1, fontFamily: 'var(--font-mono)' }}>{'{}'}</span>
            <span className="ws-dot" style={{ top: '2px', right: '2px', width: '4px', height: '4px', background: 'var(--border-hairline)' }} />
          </div>

          {/* Share ⊞ / ✓ after copy */}
          <div
            role="button"
            onClick={handleShare}
            title="Copy share link"
            style={{
              position: 'relative', width: '28px', height: '28px',
              background: copyFlash ? 'var(--accent-muted)' : 'var(--surface-well)',
              border: `1px solid ${copyFlash ? 'var(--accent-primary)' : 'var(--border-hairline)'}`,
              clipPath: 'var(--cut)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', transition: 'background 0.15s, border-color 0.15s',
            }}
          >
            <span style={{ fontSize: copyFlash ? '11px' : '13px', color: copyFlash ? 'var(--accent-primary)' : 'var(--text-label)', lineHeight: 1 }}>
              {copyFlash ? '✓' : '⊞'}
            </span>
            <span className="ws-dot" style={{ top: '2px', right: '2px', width: '4px', height: '4px', background: 'var(--border-hairline)' }} />
          </div>

          <span style={{ width: '1px', height: '16px', background: 'var(--border-hairline)', flexShrink: 0 }} />

          {/* NEW BEAT */}
          <div
            role="button"
            onClick={handleNewBeat}
            style={{
              position: 'relative', width: '84px', height: '28px',
              background: 'transparent',
              border: '1px solid var(--border-hairline)',
              clipPath: 'var(--cut)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <span style={{
              fontFamily: 'var(--font-ui)', fontWeight: 500, fontSize: '10px',
              letterSpacing: '.08em', color: 'var(--text-label)', whiteSpace: 'nowrap',
            }}>
              NEW BEAT
            </span>
            <span className="ws-dot" style={{ top: '2px', right: '2px', width: '4px', height: '4px', background: 'var(--border-hairline)' }} />
          </div>
        </div>
      </div>

      {/* ══ CONTENT ROW · flex:1 ══════════════════════════════ */}
      <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>

        {/* ── PATTERN SIDEBAR · 180px ──────────────────────── */}
        <div style={{
          width: '180px', flexShrink: 0, zIndex: 10,
          background: 'var(--surface-panel)',
          borderRight: '1px solid var(--border-hairline)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}>

          {/* Header */}
          <div style={{
            height: '32px', flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '0 10px 0 12px',
            borderBottom: '1px solid var(--border-hairline)',
          }}>
            <span style={{
              fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
              fontSize: '9px', letterSpacing: '.22em', color: 'var(--text-label)',
            }}>
              PATTERNS
            </span>
            <div
              role="button"
              title="Add pattern"
              onClick={addPattern}
              style={{
                position: 'relative', width: '20px', height: '20px',
                background: 'var(--surface-well)',
                border: '1px solid var(--border-hairline)',
                clipPath: 'var(--cut)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, cursor: 'pointer',
              }}
            >
              <span style={{ fontFamily: 'var(--font-ui)', fontSize: '13px', color: 'var(--accent-primary)', lineHeight: 1 }}>+</span>
            </div>
          </div>

          {/* Pattern list — interactive */}
          {patterns.map(p => {
            const isActive = p.id === currentPatternId
            return (
              <div
                key={p.id}
                className={`ws-pattern-row${isActive ? ' ws-pattern-row--active' : ''}`}
                onClick={() => !isActive && selectPattern(p.id)}
                style={{ cursor: isActive ? 'default' : 'pointer' }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0, flex: 1 }}>
                  <span style={{
                    fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
                    fontSize: '11px', letterSpacing: '.03em',
                    color: isActive ? 'var(--text-display)' : 'var(--text-label)',
                    lineHeight: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>
                    {p.name}
                  </span>
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: '9px',
                    color: isActive ? 'var(--text-label)' : 'var(--text-muted)',
                    lineHeight: 1, whiteSpace: 'nowrap',
                  }}>
                    {p.bars} {p.bars === 1 ? 'bar' : 'bars'} · {bpm} BPM
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '4px', alignItems: 'center', flexShrink: 0 }}>
                  {/* Add to arrangement */}
                  <span
                    role="button"
                    title="Add to arrangement"
                    onClick={(e) => { e.stopPropagation(); addToArrangement(p.id) }}
                    style={{ fontSize: '10px', color: 'var(--text-muted)', cursor: 'pointer', lineHeight: 1 }}
                  >+</span>

                  {/* Delete (only when more than 1 pattern) */}
                  {patterns.length > 1 && (
                    <span
                      role="button"
                      title="Delete pattern"
                      onClick={(e) => { e.stopPropagation(); deletePattern(p.id) }}
                      style={{ fontSize: '9px', color: 'var(--text-muted)', cursor: 'pointer', lineHeight: 1 }}
                    >✕</span>
                  )}
                </div>
              </div>
            )
          })}

          {/* SONG MODE */}
          <div style={{ borderTop: '1px solid var(--border-hairline)', flexShrink: 0 }}>
            <div
              role="button"
              onClick={toggleSongMode}
              style={{
                height: '32px', display: 'flex', alignItems: 'center',
                justifyContent: 'space-between', padding: '0 12px', cursor: 'pointer',
              }}
            >
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: '9px',
                letterSpacing: '.18em',
                color: isSongMode ? 'var(--accent-primary)' : 'var(--text-muted)',
              }}>
                SONG MODE
              </span>
              <span style={{ fontSize: '10px', color: isSongMode ? 'var(--accent-primary)' : 'var(--border-hairline)' }}>
                {isSongMode ? '▾' : '▸'}
              </span>
            </div>

            {isSongMode && (
              <div style={{ padding: '0 12px 10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {arrangement.length === 0 ? (
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: '9px',
                    letterSpacing: '.12em', color: 'var(--text-muted)',
                  }}>
                    Click + on a pattern to add it
                  </span>
                ) : (
                  arrangement.map((pid, idx) => {
                    const p = patterns.find(x => x.id === pid)
                    const isPlayingSlot = isPlaying && isSongMode && idx === playingSlotIndex
                    return (
                      <div
                        key={idx}
                        draggable
                        onDragStart={() => setDragSlot(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (dragSlot !== null && dragSlot !== idx) moveArrangementSlot(dragSlot, idx)
                          setDragSlot(null)
                        }}
                        onDragEnd={() => setDragSlot(null)}
                        title="Drag to reorder"
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          padding: '3px 6px', gap: '6px',
                          background: 'var(--surface-app)',
                          border: `1px solid ${isPlayingSlot ? 'var(--accent-primary)' : 'var(--border-groove)'}`,
                          cursor: 'grab',
                          opacity: dragSlot === idx ? 0.4 : 1,
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0 }}>
                          {isPlayingSlot && (
                            <span style={{
                              width: '4px', height: '4px', flexShrink: 0,
                              background: 'var(--accent-active)',
                              boxShadow: '0 0 4px rgba(255,160,30,.85)',
                            }} />
                          )}
                          <span style={{
                            fontFamily: 'var(--font-mono)', fontSize: '9px',
                            color: isPlayingSlot ? 'var(--text-display)' : 'var(--text-label)',
                            lineHeight: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                          }}>
                            {p?.name ?? pid}
                          </span>
                        </span>
                        <span
                          role="button"
                          onClick={() => removeFromArrangement(idx)}
                          style={{ fontSize: '9px', color: 'var(--text-muted)', cursor: 'pointer', flexShrink: 0 }}
                        >✕</span>
                      </div>
                    )
                  })
                )}
              </div>
            )}
          </div>

          {/* Spacer pushes kit strip to bottom */}
          <div style={{ flex: 1 }} />

          {/* KIT QUICK-SELECT — 7 colored squares */}
          <div style={{
            flexShrink: 0, padding: '10px 12px 12px',
            borderTop: '1px solid var(--border-hairline)',
          }}>
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: '8px',
              letterSpacing: '.22em', color: 'var(--text-muted)',
              display: 'block', marginBottom: '8px',
            }}>
              KIT
            </span>
            <div style={{ display: 'flex', gap: '4px', alignItems: 'center', flexWrap: 'nowrap' }}>
              {KITS.map(kit => {
                const active = kit.id === currentKitId
                return (
                  <div
                    key={kit.id}
                    role="button"
                    title={`${kit.name} — ${kit.descriptor}`}
                    onClick={!active ? () => { void loadKit(kit.id) } : undefined}
                    style={{
                      width: '18px', height: '18px',
                      flexShrink: 0,
                      clipPath: 'var(--cut)',
                      background: kit.color,
                      border: '1px solid var(--text-muted)',
                      opacity: active ? 1 : 0.3,
                      cursor: active ? 'default' : 'pointer',
                      outline: active ? `2px solid ${kit.color}` : 'none',
                      outlineOffset: '2px',
                    }}
                  />
                )
              })}
            </div>
          </div>
        </div>

        {/* ── MAIN BEAT MAKER AREA ─────────────────────────── */}
        <div style={{ flex: 1, overflow: 'hidden', minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <App />
        </div>
      </div>
    </div>
  )
}
