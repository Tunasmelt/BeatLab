# BEATLAB — Architecture

A browser-based, sample-accurate hip-hop beat maker. Vanilla Web Audio core,
React + Zustand UI, no backend. This document is the source of truth for how
the pieces fit together.

---

## The three golden rules

1. **The engine is framework-agnostic.** Files under `src/audio/` never import
   React, Zustand, or any UI code. The engine must be runnable in a plain script
   with `console.log` — this is literally how Phase 0 is built and proven.

2. **Commands flow down, render state flows up.** UI calls store actions; store
   actions update render state AND issue engine commands. The UI never touches
   the engine's internals directly.

3. **The playhead is pulled, not pushed.** The live step position during playback
   is read from `engine.getCurrentStep()` on a `requestAnimationFrame` loop and
   applied as a `data-step` attribute on the grid container. It never enters
   Zustand state.

---

## Layered architecture

```
┌──────────────────────────────────────────────┐
│  React UI            src/components/          │
│  TransportBar · SequencerGrid · StepCell      │  renders store state
└──────────────────────────────────────────────┘  calls store actions
                  │ actions          ▲ render state
                  ▼                  │
┌──────────────────────────────────────────────┐
│  Zustand store       src/state/               │
│  bpm · isPlaying · swing · pattern · kit      │  serializable source of truth
└──────────────────────────────────────────────┘
                  │ commands
                  ▼
┌──────────────────────────────────────────────┐
│  Audio engine        src/audio/  (NO React)   │
│  AudioEngine · Scheduler · SampleBank         │  owns AudioContext + timing
└──────────────────────────────────────────────┘
        ▲
        │ engine.getCurrentStep() pulled via rAF — bypasses the store entirely
```

The engine holds its own **playback copy** of the pattern. The store is the
canonical editable copy. On every edit the store mirrors the change to the engine
via a command call. This small duplication is deliberate — it lets the engine run
standalone (rule 1) and stay testable without React.

---

## Folder structure

```
beatlab/
├── CLAUDE.md                    ← agent workspace config (read at session start)
├── HANDOFF.md                   ← session state (read/write every session)
├── package.json
├── tsconfig.json
├── vite.config.ts
│
├── public/
│   └── kits/
│       ├── boom-bap/            ← kick.wav  snare.wav  hat.wav  perc.wav
│       ├── trap/                ← kick.wav  clap.wav   hat.wav  808.wav
│       └── sp-404/              ← kick.wav  snare.wav  hat.wav  808.wav
│
├── docs/
│   ├── ARCHITECTURE.md          ← this file
│   ├── DESIGN_SYSTEM.md         ← full locked token system
│   └── plans/
│       ├── phase-0-audio-engine.md
│       ├── phase-1-sequencer-ui.md
│       ├── phase-2-groove.md
│       └── phase-3-piano-roll.md
│
└── src/
    ├── audio/                   ← VANILLA TS ONLY — no React imports ever
    │   ├── AudioEngine.ts       ← singleton orchestrator + public API
    │   ├── Scheduler.ts         ← lookahead clock (Tale of Two Clocks)
    │   ├── SampleBank.ts        ← load/decode/cache buffers, fire one-shots
    │   └── audio.types.ts       ← engine-side types
    │
    ├── model/
    │   ├── types.ts             ← shared serializable data model
    │   └── kits.ts              ← kit manifest (id → sample → file path)
    │
    ├── state/
    │   └── useSequencerStore.ts ← Zustand: render state + actions → engine
    │
    ├── components/
    │   ├── App.tsx
    │   ├── TransportBar.tsx
    │   ├── SequencerGrid.tsx
    │   ├── Track.tsx
    │   └── StepCell.tsx
    │
    ├── hooks/
    │   ├── usePlayhead.ts       ← rAF loop → data-step attribute on grid
    │   └── useAudioInit.ts      ← iOS-safe AudioContext resume on first gesture
    │
    ├── styles/
    │   ├── tokens.css           ← ALL design values as CSS custom properties
    │   ├── animations.css       ← cell-flash keyframes + reduced-motion overrides
    │   ├── grid.css             ← cell clip-path, group gaps, muted row
    │   └── transport.css        ← BPM well, play button, swing thumb
    │
    └── lib/
        └── storage.ts           ← IndexedDB autosave + JSON export + URL share
```

---

## The audio engine — three modules

### SampleBank.ts

Owns the sample cache and the node lifecycle.

```typescript
class SampleBank {
  constructor(private ctx: AudioContext) {}

  // Decode each file ONCE at startup, cache by sampleId
  async load(manifest: Record<string, string>): Promise<void>

  // Create a disposable source → gain → destination, start at `time`
  // Source node is NEVER stored — fire and forget
  trigger(sampleId: string, time: number, velocity: number): void
}
```

`trigger()` builds a fresh `AudioBufferSourceNode` + `GainNode` per hit,
calls `.start(time)`, then lets both be garbage-collected on `onended`.
No source node is ever reused or retained — this is intentional Web Audio design.

### Scheduler.ts

The accuracy core. Knows nothing about samples — decides WHICH step fires
at WHICH AudioContext time and calls back.

```typescript
class Scheduler {
  lookahead = 25            // ms — setInterval wake period (slop is fine here)
  scheduleAheadTime = 0.1   // s  — how far ahead we schedule on the audio clock

  start(): void
  stop(): void
  setBpm(bpm: number): void
  setSwing(amount: number): void  // 0..1
  getCurrentStep(): number        // pulled by usePlayhead, NOT pushed

  // Injected callback — engine wires this to SampleBank
  onStep: (step: number, audioContextTime: number) => void
}
```

The loop: every `lookahead` ms, while `nextNoteTime < ctx.currentTime + scheduleAheadTime`,
fire `onStep(currentStep, nextNoteTime)` then advance.
`secondsPerStep = 60 / bpm / 4` (16th notes in 4/4).
Swing: offset odd steps by `swing * secondsPerStep * 0.5`.

### AudioEngine.ts

The only object the Zustand store ever talks to. Owns the AudioContext,
the scheduler, and the sample bank.

```typescript
class AudioEngine {
  // Lifecycle
  async init(): Promise<void>         // create ctx, load + decode current kit
  async resume(): Promise<void>       // iOS-safe — call on FIRST user gesture

  // Transport
  play(): void
  stop(): void
  setBpm(bpm: number): void
  setSwing(amount: number): void

  // Pattern editing (store mirrors edits here)
  toggleStep(trackId: string, step: number): void
  setStepVelocity(trackId: string, step: number, v: number): void
  setTrackVolume(trackId: string, v: number): void
  setTrackMuted(trackId: string, muted: boolean): void
  loadPattern(pattern: Pattern): void

  // Playhead — pulled by rAF, not pushed
  getCurrentStep(): number
}

// Exported singleton — import this everywhere
export const engine = new AudioEngine()
```

---

## Data model

Designed to be **serializable from day one** — no class instances, no functions.
This makes IndexedDB save, JSON export, and URL-share free later.

Velocity and swing fields exist now even though Phase 1 only reads `on` —
Phase 2 needs zero migration.

```typescript
// src/model/types.ts

export type SampleId = string

export interface Step {
  on: boolean
  velocity: number    // 0..1, default 0.8
}

export interface Track {
  id: string
  name: string        // "KICK" | "SNARE" | "HAT" | "808"
  sampleId: SampleId
  steps: Step[]       // length = stepsPerBar * bars (16 for v1)
  volume: number      // 0..1
  muted: boolean
}

export interface Pattern {
  id: string
  name: string
  bars: number        // 1 for Phase 1
  stepsPerBar: number // 16
  tracks: Track[]
}

export interface ProjectState {
  bpm: number         // 90 default
  swing: number       // 0..1, default 0
  patterns: Pattern[]
  currentPatternId: string
}
```

---

## Zustand store shape

```typescript
// src/state/useSequencerStore.ts

interface SequencerStore {
  // Render state (React reads these)
  bpm: number
  swing: number
  isPlaying: boolean      // low-frequency boolean only — NOT the live step
  pattern: Pattern

  // Actions (each updates store AND calls engine)
  togglePlay(): void
  setBpm(bpm: number): void
  setSwing(amount: number): void
  toggleStep(trackId: string, step: number): void
  setVelocity(trackId: string, step: number, v: number): void
  setTrackVolume(trackId: string, v: number): void
  toggleMute(trackId: string): void
  loadKit(kitId: string): Promise<void>
}
```

`isPlaying` lives in the store because it flips rarely (play/stop clicks).
The current playing **step index** does NOT — that's pulled via rAF.

---

## Data flow

### Edit a step
```
StepCell onClick
  → store.toggleStep(trackId, stepIndex)
    → set(state) so cell re-renders
    → engine.toggleStep(trackId, stepIndex)  ← next loop picks it up
```

### Start playback
```
TransportBar Play click
  → store.togglePlay()
    → set({ isPlaying: true })
    → engine.resume()   ← iOS-safe, no-ops if already running
    → engine.play()
```

### Move playhead (the fast path — no React state)
```
usePlayhead() rAF loop
  → n = engine.getCurrentStep()
  → gridRef.current.dataset.step = String(n)
  → CSS [data-step="n"] .step-cell:nth-child(n) { highlights column }
```

This is the path that keeps it smooth. One `data-step` attribute on the grid
container, CSS does the column highlight. React renders nothing on the beat.

---

## Assets and persistence

### Samples
Static `.wav` files in `public/kits/`. `model/kits.ts` maps kit → sample IDs → paths.
On startup (or kit switch) `SampleBank.load()` fetches and decodes all sounds.

**Rule: decode once at load. Never fetch on play. Never.**

### Saving beats
`lib/storage.ts` serializes `ProjectState` to plain JSON:

| Method | How |
|--------|-----|
| **Autosave** | `localStorage` on every pattern edit |
| **Export** | Download `.beat.json` file |
| **Import** | Upload `.beat.json` file |
| **Share** | Base64-encode JSON → URL hash `#b=...` |

All four are near-free because the model is already plain serializable data.

---

## Phase map

| Phase | New files | What it unlocks |
|-------|-----------|-----------------|
| 0 — Engine | `audio/*` | Proven timing with console.log, no UI |
| 1 — Grid UI | `state/` `components/` `hooks/` | Playable drum machine |
| 2 — Groove | Scheduler (swing), store (velocity) | Musical feel, humanization |
| 3 — Piano roll | `NoteTrack` type, pitched player | 808 with pitch + glide |
| 4 — Song mode | `lib/storage`, pattern chaining | Shareable beats, full product |

Phase 3 is the only one that extends the data model. Everything before it
only fills in fields that already exist.
