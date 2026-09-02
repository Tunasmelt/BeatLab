import { useRef, useEffect } from 'react'
import { type NoteTrack, type PianoNote } from '../model/types'
import '../styles/piano-roll.css'

// ── Layout constants (exported for usePlayhead) ────────────────────────────
export const MIDI_TOP    = 72   // C5 — highest note shown
export const MIDI_BOTTOM = 36   // C2 — lowest note shown
export const TOTAL_SEMITONES = MIDI_TOP - MIDI_BOTTOM  // 36
export const ROW_H  = 8         // px per semitone row
export const ROLL_HEIGHT = TOTAL_SEMITONES * ROW_H     // 288
export const CELL_W = 58        // cell-size(56) + cell-gap(2)
export const PIANO_W = 32       // keyboard strip width

const BLACK_KEY_OFFSETS = new Set([1, 3, 6, 8, 10])  // semitone offsets within octave

// ── Drag state refs ─────────────────────────────────────────────────────────

type DragState =
  | { kind: 'move'; noteId: string; startPitch: number; startStep: number; pointerX: number; pointerY: number; el: HTMLElement }
  | { kind: 'resize'; noteId: string; startDuration: number; pointerX: number; el: HTMLElement }

// ── Component ────────────────────────────────────────────────────────────────

interface PianoRollProps {
  track: NoteTrack
  totalSteps: number
  onAddNote: (note: PianoNote) => void
  onRemoveNote: (noteId: string) => void
  onUpdateNote: (noteId: string, updates: Partial<PianoNote>) => void
  playheadRef?: React.RefObject<HTMLDivElement>
}

export default function PianoRoll({
  track,
  totalSteps,
  onAddNote,
  onRemoveNote,
  onUpdateNote,
  playheadRef,
}: PianoRollProps) {
  const dragRef = useRef<DragState | null>(null)
  const noteElsRef = useRef<Map<string, HTMLElement>>(new Map())
  const keysRef = useRef<HTMLDivElement>(null)
  const noteGridRef = useRef<HTMLDivElement>(null)

  // Sync vertical scroll: note-grid drives, piano-keys follows
  const syncScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const scrollTop = (e.currentTarget as HTMLDivElement).scrollTop
    if (keysRef.current) keysRef.current.scrollTop = scrollTop
  }

  // Scroll to C3 on mount so the most-used octave is centred in the 160px window
  // C3 = MIDI 48; from top: (MIDI_TOP - 48) * ROW_H = (72 - 48) * 8 = 192px
  useEffect(() => {
    if (noteGridRef.current) noteGridRef.current.scrollTop = 192
  }, [])

  const gridWidth = totalSteps * CELL_W

  // ── Helper: row metadata ───────────────────────────────────────────────────

  function rowMeta(midiFromTop: number) {
    const midi = MIDI_TOP - 1 - midiFromTop
    const semitone = midi % 12
    const isBlack = BLACK_KEY_OFFSETS.has(semitone)
    const isC = semitone === 0
    return { midi, isBlack, isC }
  }

  // ── Grid click → add note ─────────────────────────────────────────────────

  function handleGridClick(e: React.MouseEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest('.piano-roll__note')) return

    const el = e.currentTarget as HTMLDivElement
    const rect = el.getBoundingClientRect()
    // Account for scroll position so click coords map to content space, not viewport space
    const relX = e.clientX - rect.left + el.scrollLeft
    const relY = e.clientY - rect.top + el.scrollTop

    const step  = Math.max(0, Math.min(totalSteps - 1, Math.floor(relX / CELL_W)))
    const pitch = Math.max(MIDI_BOTTOM, Math.min(MIDI_TOP - 1,
      MIDI_TOP - 1 - Math.floor(relY / ROW_H)
    ))

    onAddNote({
      id: crypto.randomUUID(),
      pitch,
      startStep: step,
      duration: 1,
      velocity: 0.8,
    })
  }

  // ── Note pointer interactions ─────────────────────────────────────────────

  function handleNotePointerDown(
    e: React.PointerEvent<HTMLDivElement>,
    note: PianoNote,
  ) {
    if (e.button !== 0) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    const el = e.currentTarget as HTMLElement

    dragRef.current = {
      kind: 'move',
      noteId: note.id,
      startPitch: note.pitch,
      startStep: note.startStep,
      pointerX: e.clientX,
      pointerY: e.clientY,
      el,
    }
  }

  function handleNotePointerMove(
    e: React.PointerEvent<HTMLDivElement>,
    note: PianoNote,
  ) {
    const drag = dragRef.current
    if (!drag || drag.kind !== 'move' || drag.noteId !== note.id) return
    if (e.buttons === 0) return

    const deltaStep  = Math.round((e.clientX - drag.pointerX) / CELL_W)
    const deltaPitch = -Math.round((e.clientY - drag.pointerY) / ROW_H)

    const newStep  = Math.max(0, Math.min(totalSteps - 1, drag.startStep + deltaStep))
    const newPitch = Math.max(MIDI_BOTTOM, Math.min(MIDI_TOP - 1, drag.startPitch + deltaPitch))

    // Optimistic DOM preview — no React re-render during drag
    const el = noteElsRef.current.get(note.id)
    if (el) {
      el.style.left  = `${newStep * CELL_W}px`
      el.style.top   = `${(MIDI_TOP - 1 - newPitch) * ROW_H}px`
    }
  }

  function handleNotePointerUp(
    e: React.PointerEvent<HTMLDivElement>,
    note: PianoNote,
  ) {
    const drag = dragRef.current
    if (!drag || drag.kind !== 'move' || drag.noteId !== note.id) return

    const deltaStep  = Math.round((e.clientX - drag.pointerX) / CELL_W)
    const deltaPitch = -Math.round((e.clientY - drag.pointerY) / ROW_H)

    const newStep  = Math.max(0, Math.min(totalSteps - 1, drag.startStep + deltaStep))
    const newPitch = Math.max(MIDI_BOTTOM, Math.min(MIDI_TOP - 1, drag.startPitch + deltaPitch))

    if (newStep !== note.startStep || newPitch !== note.pitch) {
      onUpdateNote(note.id, { startStep: newStep, pitch: newPitch })
    }
    dragRef.current = null
  }

  // ── Resize handle interactions ────────────────────────────────────────────

  function handleResizePointerDown(
    e: React.PointerEvent<HTMLDivElement>,
    note: PianoNote,
  ) {
    if (e.button !== 0) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)

    dragRef.current = {
      kind: 'resize',
      noteId: note.id,
      startDuration: note.duration,
      pointerX: e.clientX,
      el: noteElsRef.current.get(note.id)!,
    }
  }

  function handleResizePointerMove(
    e: React.PointerEvent<HTMLDivElement>,
    note: PianoNote,
  ) {
    const drag = dragRef.current
    if (!drag || drag.kind !== 'resize' || drag.noteId !== note.id) return
    if (e.buttons === 0) return

    const deltaDur = (e.clientX - drag.pointerX) / CELL_W
    const raw = drag.startDuration + deltaDur
    const newDur = Math.max(0.5, Math.round(raw * 2) / 2)

    const el = noteElsRef.current.get(note.id)
    if (el) {
      el.style.width = `${newDur * CELL_W - 2}px`
    }
  }

  function handleResizePointerUp(
    e: React.PointerEvent<HTMLDivElement>,
    note: PianoNote,
  ) {
    const drag = dragRef.current
    if (!drag || drag.kind !== 'resize' || drag.noteId !== note.id) return

    const deltaDur = (e.clientX - drag.pointerX) / CELL_W
    const raw = drag.startDuration + deltaDur
    const newDur = Math.max(0.5, Math.round(raw * 2) / 2)

    if (newDur !== note.duration) {
      onUpdateNote(note.id, { duration: newDur })
    }
    dragRef.current = null
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="piano-roll">
      {/* Piano keyboard strip — height controlled by CSS (160px), scrollTop synced from note-grid */}
      <div ref={keysRef} className="piano-keys">
        {Array.from({ length: TOTAL_SEMITONES }, (_, i) => {
          const { midi, isBlack, isC } = rowMeta(i)
          const octave = Math.floor(midi / 12) - 1
          return (
            <div
              key={midi}
              className={`piano-key ${isBlack ? 'piano-key--black' : 'piano-key--white'}`}
              style={{ height: `${ROW_H}px` }}
            >
              {isC && (
                <span className="piano-key--c-label">C{octave}</span>
              )}
            </div>
          )
        })}
      </div>

      {/* Note grid — height controlled by CSS (160px), scrolls vertically to show all 36 rows */}
      <div
        ref={noteGridRef}
        className="note-grid"
        style={{ width: `${gridWidth}px` }}
        onClick={handleGridClick}
        onScroll={syncScroll}
      >
        {/* Background rows */}
        {Array.from({ length: TOTAL_SEMITONES }, (_, i) => {
          const { midi, isBlack, isC } = rowMeta(i)
          return (
            <div
              key={midi}
              className={[
                'note-grid__row',
                isBlack ? 'note-grid__row--black' : 'note-grid__row--white',
                isC ? 'note-grid__row--c' : '',
              ].join(' ')}
              style={{ height: `${ROW_H}px` }}
            />
          )
        })}

        {/* Beat-group dividers (every 4 steps) */}
        {Array.from({ length: Math.floor(totalSteps / 4) + 1 }, (_, beat) => (
          <div
            key={beat}
            style={{
              position: 'absolute',
              top: 0, bottom: 0,
              left: `${beat * 4 * CELL_W}px`,
              width: '1px',
              background: 'var(--border-hairline)',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />
        ))}

        {/* Step dividers (every 1 step, lighter) */}
        {Array.from({ length: totalSteps }, (_, step) => (
          step % 4 !== 0 && (
            <div
              key={step}
              style={{
                position: 'absolute',
                top: 0, bottom: 0,
                left: `${step * CELL_W}px`,
                width: '1px',
                background: 'var(--border-groove)',
                pointerEvents: 'none',
                zIndex: 1,
              }}
            />
          )
        ))}

        {/* Notes */}
        {track.notes.map(note => (
          <div
            key={note.id}
            ref={(el) => {
              if (el) noteElsRef.current.set(note.id, el)
              else noteElsRef.current.delete(note.id)
            }}
            className="piano-roll__note"
            style={{
              top: `${(MIDI_TOP - 1 - note.pitch) * ROW_H}px`,
              left: `${note.startStep * CELL_W}px`,
              width: `${note.duration * CELL_W - 2}px`,
              height: `${ROW_H - 1}px`,
              opacity: Math.max(0.4, note.velocity),
            }}
            onPointerDown={(e) => handleNotePointerDown(e, note)}
            onPointerMove={(e) => handleNotePointerMove(e, note)}
            onPointerUp={(e) => handleNotePointerUp(e, note)}
            onPointerCancel={() => { dragRef.current = null }}
            onClick={(e) => e.stopPropagation()}
            onContextMenu={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onRemoveNote(note.id)
            }}
          >
            {/* Resize handle — right edge */}
            <div
              className="piano-roll__note-resize"
              onPointerDown={(e) => handleResizePointerDown(e, note)}
              onPointerMove={(e) => handleResizePointerMove(e, note)}
              onPointerUp={(e) => handleResizePointerUp(e, note)}
              onPointerCancel={() => { dragRef.current = null }}
            />
          </div>
        ))}

        {/* Playhead line */}
        <div ref={playheadRef} className="piano-roll__playhead" />
      </div>
    </div>
  )
}
