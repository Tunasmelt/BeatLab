# Phase 3 — Pitched 808 Playback & Piano Roll

## Goal
808 track becomes a pitched NoteTrack with a piano roll editor.
Kick/snare/hat remain StepTracks unchanged.

## Data model
```
StepTrack (type:'step') — has steps[]        → kick, snare, hat
NoteTrack (type:'note') — has notes[]        → 808
PianoNote: { id, pitch (MIDI), startStep, duration (steps), velocity }
```

## Audio
- `SampleBank.trigger()` gains `playbackRate` + `duration` params
- `midiNoteToRate(midi)` converts MIDI pitch to playbackRate
- `SampleBank.triggerWithGlide()` for smooth pitch slides
- Engine's `onStep()` dispatches to step or note logic by track type

## UI (PianoRoll component)
- 36-row grid: C5 (MIDI 72) → C2 (MIDI 36), 8px rows
- 32px piano keyboard strip on left (black/white key colours)
- Click empty → add note; right-click note → delete
- Drag note body → move; drag right edge → resize
- All drags use pointer capture + ref (no React state during drag)
- Playhead line threads through both step grid and piano roll

## Tasks
1. [x] SampleBank: playbackRate + duration + pitch utilities
2. [x] types.ts: StepTrack/NoteTrack discriminated union, AnyTrack, PianoNote
3. [x] AudioEngine: NoteTrack onStep, _bpm, addNote/removeNote/updateNote
4. [x] PianoRoll.tsx + piano-roll.css
5. [x] SequencerGrid: wire PianoRoll for NoteTrack rows
6. [x] SampleBank.triggerWithGlide + AudioEngine glide logic
7. [x] Playhead line in piano roll via usePlayhead

## Typecheck gate
Each task typecheck-gates the next. No forward progress with TS errors.

## Key constants (PianoRoll.tsx)
```
MIDI_TOP = 72, MIDI_BOTTOM = 36, ROW_H = 8, CELL_W = 58, PIANO_W = 32
ROLL_HEIGHT = 36 * 8 = 288
```

## Glide rule
Two notes on the same track where note A ends at or after note B's startStep
→ pitch ramps from A's rate to B's rate in 60ms using linearRampToValueAtTime.
