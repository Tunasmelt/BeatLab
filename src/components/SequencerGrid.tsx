import { useRef, useState, useCallback } from 'react'
import { useSequencerStore } from '../state/useSequencerStore'
import { usePlayhead } from '../hooks/usePlayhead'
import { type StepTrack, type NoteTrack } from '../model/types'
import StepCell from './StepCell'
import VelocityPopover from './VelocityPopover'
import PianoRoll from './PianoRoll'
import FreesoundPanel from './FreesoundPanel'

const GROUPS = [0, 4, 8, 12] as const
const GROUP_OFFSETS = [0, 1, 2, 3] as const

interface VelocityPopoverState {
  trackId: string
  stepIndex: number
  rect: DOMRect
}

export default function SequencerGrid() {
  const pattern    = useSequencerStore(s => s.pattern)
  const isPlaying  = useSequencerStore(s => s.isPlaying)
  const toggleStep = useSequencerStore(s => s.toggleStep)
  const setVelocity = useSequencerStore(s => s.setVelocity)
  const toggleMute = useSequencerStore(s => s.toggleMute)
  const setVolume  = useSequencerStore(s => s.setTrackVolume)
  const addNote    = useSequencerStore(s => s.addNote)
  const removeNote = useSequencerStore(s => s.removeNote)
  const updateNote = useSequencerStore(s => s.updateNote)

  const pianoRollPlayheadRef = useRef<HTMLDivElement>(null)
  const gridRef = usePlayhead({ enabled: isPlaying, pianoRollRef: pianoRollPlayheadRef })

  const [velPopover, setVelPopover] = useState<VelocityPopoverState | null>(null)
  const [fsTrackId, setFsTrackId]   = useState<string | null>(null)

  const handleVelocityEdit = useCallback(
    (trackId: string, stepIndex: number, rect: DOMRect) => {
      setVelPopover({ trackId, stepIndex, rect })
    },
    []
  )

  const handleVelocityChange = useCallback(
    (v: number) => {
      if (!velPopover) return
      setVelocity(velPopover.trackId, velPopover.stepIndex, v)
    },
    [velPopover, setVelocity]
  )

  const handleVelocityClear = useCallback(() => {
    if (!velPopover) return
    // Toggle OFF only if it's currently ON (it should be, since popover only opens on ON cells)
    const track = pattern.tracks.find(t => t.id === velPopover.trackId)
    if (track?.type === 'step' && track.steps[velPopover.stepIndex]?.on) {
      toggleStep(velPopover.trackId, velPopover.stepIndex)
    }
  }, [velPopover, pattern, toggleStep])

  const handleVelocityClose = useCallback(() => setVelPopover(null), [])

  // Current velocity for the open popover (re-computed as store updates)
  const popoverTrack = velPopover
    ? pattern.tracks.find(t => t.id === velPopover.trackId)
    : undefined
  const popoverVelocity = (popoverTrack?.type === 'step'
    ? popoverTrack.steps[velPopover!.stepIndex]?.velocity
    : undefined) ?? 0.8

  return (
    <>
      <div
        ref={gridRef}
        className="sequencer-grid"
        style={{ padding: 'var(--gap)', overflowX: 'auto' }}
      >
        {/* ── Step number strip ──────────────────────────────── */}
        <div className="step-number-strip">
          {GROUPS.map(groupStart => (
            <div key={groupStart} className="step-number-group">
              {GROUP_OFFSETS.map(offset => (
                <div key={offset} className="step-number">
                  {groupStart + offset + 1}
                </div>
              ))}
            </div>
          ))}

          {/* Playhead triangle — positioned imperatively by usePlayhead */}
          {isPlaying && <div className="playhead-marker" />}
        </div>

        {/* ── Track rows + playhead ───────────────────────────── */}
        {/* tracks-wrapper provides the position:relative context for the playhead line,
            so its left value is measured from the same origin as the track cells */}
        <div className="tracks-wrapper">
          {pattern.tracks.map(track => {
            if (track.type === 'note') {
              return (
                <NoteTrackRow
                  key={track.id}
                  track={track}
                  totalSteps={pattern.stepsPerBar * pattern.bars}
                  onToggleMute={() => toggleMute(track.id)}
                  onVolumeChange={(v) => setVolume(track.id, v)}
                  onAddNote={(note) => addNote(track.id, note)}
                  onRemoveNote={(noteId) => removeNote(track.id, noteId)}
                  onUpdateNote={(noteId, updates) => updateNote(track.id, noteId, updates)}
                  playheadRef={pianoRollPlayheadRef}
                  onOpenFreesound={() => setFsTrackId(track.id)}
                />
              )
            }
            return (
              <TrackRow
                key={track.id}
                track={track}
                onToggleStep={(i) => toggleStep(track.id, i)}
                onToggleMute={() => toggleMute(track.id)}
                onVolumeChange={(v) => setVolume(track.id, v)}
                onVelocityEdit={(stepIndex, rect) =>
                  handleVelocityEdit(track.id, stepIndex, rect)
                }
                onOpenFreesound={() => setFsTrackId(track.id)}
              />
            )
          })}

          {/* Playhead vertical line — positioned imperatively by usePlayhead */}
          {isPlaying && <div className="playhead-line" />}
        </div>
      </div>

      {/* Velocity popover — rendered via portal in VelocityPopover */}
      {velPopover && (
        <VelocityPopover
          rect={velPopover.rect}
          velocity={popoverVelocity}
          onVelocityChange={handleVelocityChange}
          onClear={handleVelocityClear}
          onClose={handleVelocityClose}
        />
      )}

      {/* Freesound panel — slides in from the right */}
      {fsTrackId && (() => {
        const fsTrack = pattern.tracks.find(t => t.id === fsTrackId)
        return fsTrack ? (
          <FreesoundPanel
            trackId={fsTrackId}
            trackName={fsTrack.name}
            onClose={() => setFsTrackId(null)}
          />
        ) : null
      })()}
    </>
  )
}

// ── TrackRow ────────────────────────────────────────────────────────────

interface TrackRowProps {
  track: StepTrack
  onToggleStep: (stepIndex: number) => void
  onToggleMute: () => void
  onVolumeChange: (v: number) => void
  onVelocityEdit: (stepIndex: number, rect: DOMRect) => void
  onOpenFreesound: () => void
}

function TrackRow({
  track,
  onToggleStep,
  onToggleMute,
  onVolumeChange,
  onVelocityEdit,
  onOpenFreesound,
}: TrackRowProps) {
  return (
    <div className={`track-row${track.muted ? ' track-row--muted' : ''}`}>
      <TrackHeader
        name={track.name}
        show808Label={track.id === '808'}
        muted={track.muted}
        volume={track.volume}
        onMute={onToggleMute}
        onVolumeChange={onVolumeChange}
        onOpenFreesound={onOpenFreesound}
      />

      {GROUPS.map(groupStart => (
        <div key={groupStart} className="cell-group">
          {GROUP_OFFSETS.map(offset => {
            const stepIndex = groupStart + offset
            const step = track.steps[stepIndex]
            return (
              <StepCell
                key={stepIndex}
                on={step?.on ?? false}
                downbeat={stepIndex % 4 === 0}
                velocity={step?.velocity ?? 0.8}
                stepIndex={stepIndex}
                onClick={() => onToggleStep(stepIndex)}
                onVelocityEdit={(rect) => onVelocityEdit(stepIndex, rect)}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}

// ── NoteTrackRow — 808 piano roll row ──────────────────────────────────

interface NoteTrackRowProps {
  track: NoteTrack
  totalSteps: number
  onToggleMute: () => void
  onVolumeChange: (v: number) => void
  onAddNote: (note: import('../model/types').PianoNote) => void
  onRemoveNote: (noteId: string) => void
  onUpdateNote: (noteId: string, updates: Partial<import('../model/types').PianoNote>) => void
  playheadRef?: React.RefObject<HTMLDivElement>
  onOpenFreesound: () => void
}

function NoteTrackRow({
  track,
  totalSteps,
  onToggleMute,
  onVolumeChange,
  onAddNote,
  onRemoveNote,
  onUpdateNote,
  playheadRef,
  onOpenFreesound,
}: NoteTrackRowProps) {
  return (
    <div className={`track-row track-row--note${track.muted ? ' track-row--muted' : ''}`}>
      <TrackHeader
        name={track.name}
        show808Label={false}
        muted={track.muted}
        volume={track.volume}
        onMute={onToggleMute}
        onVolumeChange={onVolumeChange}
        onOpenFreesound={onOpenFreesound}
      />
      <PianoRoll
        track={track}
        totalSteps={totalSteps}
        onAddNote={onAddNote}
        onRemoveNote={onRemoveNote}
        onUpdateNote={onUpdateNote}
        playheadRef={playheadRef}
      />
    </div>
  )
}

// ── TrackHeader ─────────────────────────────────────────────────────────

interface TrackHeaderProps {
  name: string
  show808Label: boolean
  muted: boolean
  volume: number
  onMute: () => void
  onVolumeChange: (v: number) => void
  onOpenFreesound: () => void
}

function TrackHeader({ name, show808Label, muted, volume, onMute, onVolumeChange, onOpenFreesound }: TrackHeaderProps) {
  const faderTrackRef = useRef<HTMLDivElement>(null)

  const handleFaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    updateVolume(e)
  }

  const handleFaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons === 0) return
    updateVolume(e)
  }

  const updateVolume = (e: React.PointerEvent) => {
    const el = faderTrackRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const v = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    onVolumeChange(v)
  }

  return (
    <div className="track-header">
      <div className="track-header__top">
        <span className="track-name">{name}</span>
        {show808Label && <span className="track-tune-label">TUNE</span>}
        <div className="track-header__buttons">
          <button
            className="track-btn track-btn--fs"
            onClick={onOpenFreesound}
            aria-label={`Load sample for ${name}`}
            title="Load from Freesound"
          >
            FS
          </button>
          <button
            className={`track-btn${muted ? ' track-btn--muted' : ''}`}
            onClick={onMute}
            aria-label={muted ? `Unmute ${name}` : `Mute ${name}`}
          >
            M
          </button>
        </div>
      </div>

      {/* Volume fader */}
      <div className="track-fader">
        <div
          ref={faderTrackRef}
          className="track-fader__track"
          onPointerDown={handleFaderPointerDown}
          onPointerMove={handleFaderPointerMove}
        >
          <div
            className="track-fader__thumb"
            style={{ left: `${volume * 100}%` }}
          />
        </div>
      </div>
    </div>
  )
}
