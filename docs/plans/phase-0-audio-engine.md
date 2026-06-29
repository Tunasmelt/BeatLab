# Phase 0 — Audio Engine Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this task-by-task.

**Goal:** Build a sample-accurate vanilla TypeScript audio engine with no React dependencies, proven working with console.log timing verification before any UI exists.

**Architecture:** Three modules — SampleBank (load/cache/trigger), Scheduler (lookahead clock), AudioEngine (orchestrator + public API). Engine exports a singleton. Proven via a throwaway harness script.

**Tech Stack:** Vanilla TypeScript, Web Audio API, Vite (for dev server only during testing)

---

## Task 1: Project scaffold

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `.claudeignore`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "beatlab",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "zustand": "^5.0.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.1",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.1",
    "typescript": "^5.6.2",
    "vite": "^5.4.8"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Create vite.config.ts**

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 }
})
```

- [ ] **Step 4: Create index.html**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>BEATLAB</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 5: Create .claudeignore**

```
node_modules/
dist/
.next/
coverage/
*.log
*.lock
.env
.env.*
```

- [ ] **Step 6: Install and verify**

```bash
npm install
npm run typecheck
```
Expected: no errors (no source files yet, that's fine)

- [ ] **Step 7: Commit**

```bash
git init
git add .
git commit -m "feat: project scaffold"
```

---

## Task 2: Data model

**Files:**
- Create: `src/model/types.ts`
- Create: `src/model/kits.ts`

- [ ] **Step 1: Create src/model/types.ts**

```typescript
// Shared serializable data model.
// No class instances, no functions — plain objects only.
// This is intentional: enables free JSON save/load/URL-share.

export type SampleId = string

export interface Step {
  on: boolean
  velocity: number    // 0..1, default 0.8
}

export interface Track {
  id: string
  name: string
  sampleId: SampleId
  steps: Step[]       // length = stepsPerBar * bars
  volume: number      // 0..1
  muted: boolean
}

export interface Pattern {
  id: string
  name: string
  bars: number
  stepsPerBar: number
  tracks: Track[]
}

export interface ProjectState {
  bpm: number
  swing: number       // 0..1
  patterns: Pattern[]
  currentPatternId: string
}

// Factory — creates a default 16-step pattern
export function makeDefaultPattern(): Pattern {
  const makeSteps = (): Step[] =>
    Array.from({ length: 16 }, () => ({ on: false, velocity: 0.8 }))

  return {
    id: 'pattern-1',
    name: 'PATTERN 1',
    bars: 1,
    stepsPerBar: 16,
    tracks: [
      { id: 'kick',  name: 'KICK',  sampleId: 'kick',  steps: makeSteps(), volume: 1, muted: false },
      { id: 'snare', name: 'SNARE', sampleId: 'snare', steps: makeSteps(), volume: 1, muted: false },
      { id: 'hat',   name: 'HAT',   sampleId: 'hat',   steps: makeSteps(), volume: 1, muted: false },
      { id: '808',   name: '808',   sampleId: '808',   steps: makeSteps(), volume: 1, muted: false },
    ],
  }
}
```

- [ ] **Step 2: Create src/model/kits.ts**

```typescript
// Kit manifest — maps kit IDs to sample file paths.
// Paths are relative to /public — Vite serves public/ at root.

export interface KitManifest {
  id: string
  name: string
  samples: Record<string, string>  // sampleId → public path
}

export const KITS: KitManifest[] = [
  {
    id: 'boom-bap',
    name: 'BOOM BAP',
    samples: {
      kick:  '/kits/boom-bap/kick.wav',
      snare: '/kits/boom-bap/snare.wav',
      hat:   '/kits/boom-bap/hat.wav',
      '808': '/kits/boom-bap/808.wav',
    },
  },
  {
    id: 'trap',
    name: 'TRAP',
    samples: {
      kick:  '/kits/trap/kick.wav',
      snare: '/kits/trap/snare.wav',
      hat:   '/kits/trap/hat.wav',
      '808': '/kits/trap/808.wav',
    },
  },
  {
    id: 'sp-404',
    name: 'SP-404',
    samples: {
      kick:  '/kits/sp-404/kick.wav',
      snare: '/kits/sp-404/snare.wav',
      hat:   '/kits/sp-404/hat.wav',
      '808': '/kits/sp-404/808.wav',
    },
  },
]

export const DEFAULT_KIT_ID = 'boom-bap'

export function getKit(id: string): KitManifest {
  const kit = KITS.find(k => k.id === id)
  if (!kit) throw new Error(`Kit not found: ${id}`)
  return kit
}
```

- [ ] **Step 3: Typecheck**

```bash
npm run typecheck
```
Expected: passes with 0 errors

- [ ] **Step 4: Commit**

```bash
git add src/model/
git commit -m "feat: data model + kit manifest"
```

---

## Task 3: SampleBank

**Files:**
- Create: `src/audio/SampleBank.ts`

- [ ] **Step 1: Create src/audio/SampleBank.ts**

```typescript
// SampleBank — owns all AudioBuffer instances.
// Rule: decode ONCE, trigger many times.
// Rule: NEVER hold a reference to AudioBufferSourceNode after .start()

export class SampleBank {
  private buffers = new Map<string, AudioBuffer>()
  private ctx: AudioContext

  constructor(ctx: AudioContext) {
    this.ctx = ctx
  }

  // Load and decode all samples from a manifest.
  // Call once at startup or on kit switch. Awaitable.
  async load(manifest: Record<string, string>): Promise<void> {
    const entries = Object.entries(manifest)

    await Promise.all(
      entries.map(async ([sampleId, path]) => {
        try {
          const response = await fetch(path)
          if (!response.ok) {
            console.warn(`[SampleBank] Failed to fetch ${path}: ${response.status}`)
            return
          }
          const arrayBuffer = await response.arrayBuffer()
          const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer)
          this.buffers.set(sampleId, audioBuffer)
          console.log(`[SampleBank] Loaded: ${sampleId} (${audioBuffer.duration.toFixed(3)}s)`)
        } catch (err) {
          console.error(`[SampleBank] Error loading ${sampleId}:`, err)
        }
      })
    )

    console.log(`[SampleBank] Loaded ${this.buffers.size}/${entries.length} samples`)
  }

  // Fire a one-shot sample at a precise AudioContext time.
  // Creates a fresh source node — intentionally disposable.
  trigger(sampleId: string, time: number, velocity: number): void {
    const buffer = this.buffers.get(sampleId)
    if (!buffer) {
      console.warn(`[SampleBank] No buffer for: ${sampleId}`)
      return
    }

    // Each trigger creates disposable nodes — this is correct Web Audio design
    const source = this.ctx.createBufferSource()
    const gain = this.ctx.createGain()

    source.buffer = buffer
    gain.gain.value = Math.max(0, Math.min(1, velocity))

    source.connect(gain)
    gain.connect(this.ctx.destination)

    // Schedule at precise audio clock time — NOT Date.now(), NOT performance.now()
    source.start(time)

    // Nodes are garbage-collected automatically after onended fires
    // Do NOT store source or gain references — this is intentional
  }

  has(sampleId: string): boolean {
    return this.buffers.has(sampleId)
  }

  clear(): void {
    this.buffers.clear()
  }
}
```

- [ ] **Step 2: Typecheck**

```bash
npm run typecheck
```
Expected: 0 errors

- [ ] **Step 3: Commit**

```bash
git add src/audio/SampleBank.ts
git commit -m "feat: SampleBank — load/decode/trigger"
```

---

## Task 4: Scheduler

**Files:**
- Create: `src/audio/Scheduler.ts`

- [ ] **Step 1: Create src/audio/Scheduler.ts**

```typescript
// Scheduler — the lookahead clock.
// Based on Chris Wilson's "A Tale of Two Clocks" (2013).
//
// KEY INSIGHT: setInterval is allowed to be sloppy (±10ms is fine).
// The interval just wakes us up to LOOK AHEAD on the audio clock.
// Actual note scheduling happens on ctx.currentTime — hardware accurate.

export class Scheduler {
  // How often the JS timer wakes up (ms). Slop here is fine.
  private readonly lookahead = 25

  // How far ahead to schedule (seconds). Must be > lookahead/1000.
  // 100ms gives us a safety buffer even if setInterval drifts.
  private readonly scheduleAheadTime = 0.1

  private ctx: AudioContext
  private intervalId: ReturnType<typeof setInterval> | null = null
  private nextNoteTime = 0    // AudioContext time of next scheduled step
  private currentStep = 0     // 0-indexed, wraps at totalSteps
  private totalSteps = 16
  private _bpm = 90
  private _swing = 0          // 0..1

  // Injected callback — AudioEngine wires this to SampleBank.trigger()
  onStep: ((step: number, time: number) => void) | null = null

  constructor(ctx: AudioContext) {
    this.ctx = ctx
  }

  get bpm(): number { return this._bpm }
  get swing(): number { return this._swing }

  setBpm(bpm: number): void {
    this._bpm = Math.max(40, Math.min(200, bpm))
  }

  setSwing(amount: number): void {
    this._swing = Math.max(0, Math.min(1, amount))
  }

  setTotalSteps(steps: number): void {
    this.totalSteps = steps
  }

  start(): void {
    if (this.intervalId !== null) return  // already running

    this.currentStep = 0
    this.nextNoteTime = this.ctx.currentTime + 0.05  // small startup offset

    this.intervalId = setInterval(() => this.tick(), this.lookahead)
    console.log(`[Scheduler] Started at ${this._bpm} BPM`)
  }

  stop(): void {
    if (this.intervalId === null) return

    clearInterval(this.intervalId)
    this.intervalId = null
    this.currentStep = 0
    console.log('[Scheduler] Stopped')
  }

  // Read by usePlayhead() via rAF — pull-based, NOT pushed to React state
  getCurrentStep(): number {
    return this.currentStep
  }

  isRunning(): boolean {
    return this.intervalId !== null
  }

  private get secondsPerStep(): number {
    // 16th note duration at current BPM
    return 60 / this._bpm / 4
  }

  private tick(): void {
    // Schedule all notes that fall within the lookahead window
    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTime) {
      this.scheduleStep(this.currentStep, this.nextNoteTime)
      this.advance()
    }
  }

  private scheduleStep(step: number, time: number): void {
    this.onStep?.(step, time)
  }

  private advance(): void {
    const spStep = this.secondsPerStep

    // Swing: delay odd-indexed steps (off-beats) by a fraction of a step
    // swing=0 → straight, swing=1 → maximum shuffle
    const isOffBeat = this.currentStep % 2 === 1
    const swingOffset = isOffBeat ? this._swing * spStep * 0.3 : 0

    this.nextNoteTime += spStep + swingOffset
    this.currentStep = (this.currentStep + 1) % this.totalSteps
  }
}
```

- [ ] **Step 2: Typecheck**

```bash
npm run typecheck
```
Expected: 0 errors

- [ ] **Step 3: Commit**

```bash
git add src/audio/Scheduler.ts
git commit -m "feat: Scheduler — lookahead clock with swing"
```

---

## Task 5: AudioEngine

**Files:**
- Create: `src/audio/AudioEngine.ts`

- [ ] **Step 1: Create src/audio/AudioEngine.ts**

```typescript
// AudioEngine — orchestrator and sole public surface.
// The Zustand store ONLY calls methods on this class.
// This file NEVER imports React or Zustand.

import { SampleBank } from './SampleBank'
import { Scheduler } from './Scheduler'
import { type Pattern, type Track } from '../model/types'
import { getKit, DEFAULT_KIT_ID } from '../model/kits'

class AudioEngine {
  private ctx: AudioContext | null = null
  private bank: SampleBank | null = null
  private scheduler: Scheduler | null = null

  // Engine's own copy of the pattern — decoupled from store
  private pattern: Pattern | null = null
  private kitId = DEFAULT_KIT_ID

  // ── Lifecycle ─────────────────────────────────────────

  async init(): Promise<void> {
    if (this.ctx) return  // already initialised

    this.ctx = new AudioContext()
    this.bank = new SampleBank(this.ctx)
    this.scheduler = new Scheduler(this.ctx)

    // Wire scheduler → sample bank
    this.scheduler.onStep = (step, time) => {
      this.onStep(step, time)
    }

    await this.loadKit(this.kitId)
    console.log('[AudioEngine] Initialised, ctx state:', this.ctx.state)
  }

  // Call on FIRST user gesture — required for iOS Safari.
  // No-ops if context is already running.
  async resume(): Promise<void> {
    if (!this.ctx) await this.init()
    if (this.ctx!.state === 'suspended') {
      await this.ctx!.resume()
      console.log('[AudioEngine] Context resumed')
    }
  }

  // ── Transport ──────────────────────────────────────────

  play(): void {
    if (!this.scheduler) { console.warn('[AudioEngine] Not initialised'); return }
    this.scheduler.start()
  }

  stop(): void {
    this.scheduler?.stop()
  }

  setBpm(bpm: number): void {
    this.scheduler?.setBpm(bpm)
  }

  setSwing(amount: number): void {
    this.scheduler?.setSwing(amount)
  }

  // ── Pattern editing ────────────────────────────────────

  loadPattern(pattern: Pattern): void {
    // Deep clone so engine's copy is independent of store's copy
    this.pattern = JSON.parse(JSON.stringify(pattern))
    this.scheduler?.setTotalSteps(pattern.stepsPerBar * pattern.bars)
  }

  toggleStep(trackId: string, stepIndex: number): void {
    const track = this.getTrack(trackId)
    if (!track) return
    track.steps[stepIndex].on = !track.steps[stepIndex].on
  }

  setStepVelocity(trackId: string, stepIndex: number, velocity: number): void {
    const track = this.getTrack(trackId)
    if (!track) return
    track.steps[stepIndex].velocity = Math.max(0, Math.min(1, velocity))
  }

  setTrackVolume(trackId: string, volume: number): void {
    const track = this.getTrack(trackId)
    if (!track) return
    track.volume = Math.max(0, Math.min(1, volume))
  }

  setTrackMuted(trackId: string, muted: boolean): void {
    const track = this.getTrack(trackId)
    if (!track) return
    track.muted = muted
  }

  // ── Kit loading ────────────────────────────────────────

  async loadKit(kitId: string): Promise<void> {
    if (!this.bank || !this.ctx) return
    this.kitId = kitId
    const kit = getKit(kitId)
    await this.bank.load(kit.samples)
  }

  // ── Playhead — PULL-BASED (called by usePlayhead rAF loop) ──

  getCurrentStep(): number {
    return this.scheduler?.getCurrentStep() ?? 0
  }

  isPlaying(): boolean {
    return this.scheduler?.isRunning() ?? false
  }

  // ── Private ────────────────────────────────────────────

  private onStep(step: number, time: number): void {
    if (!this.pattern || !this.bank) return

    for (const track of this.pattern.tracks) {
      if (track.muted) continue
      const s = track.steps[step]
      if (!s?.on) continue
      this.bank.trigger(track.sampleId, time, s.velocity * track.volume)
    }
  }

  private getTrack(trackId: string): Track | undefined {
    return this.pattern?.tracks.find(t => t.id === trackId)
  }
}

// Singleton — import this everywhere, never construct directly
export const engine = new AudioEngine()
```

- [ ] **Step 2: Typecheck**

```bash
npm run typecheck
```
Expected: 0 errors

- [ ] **Step 3: Commit**

```bash
git add src/audio/AudioEngine.ts
git commit -m "feat: AudioEngine singleton — orchestrator + public API"
```

---

## Task 6: Timing proof harness

**Goal:** Prove the scheduler fires accurately BEFORE writing any React UI.
A console.log harness that runs the engine and measures timing drift.

**Files:**
- Create: `src/audio/harness.ts` (delete after verification)
- Modify: `index.html` (temporarily point to harness)

- [ ] **Step 1: Create src/audio/harness.ts**

```typescript
// TIMING PROOF HARNESS — delete after Phase 0 verification
// This file has NO React. Just engine + console.log.
//
// Expected output at 120 BPM (16th notes = 125ms each):
// Steps should fire at exactly 125ms intervals.
// Acceptable drift: < 5ms. Bad drift: > 15ms.

import { engine } from './AudioEngine'
import { makeDefaultPattern } from '../model/types'

async function runHarness() {
  console.log('=== BEATLAB TIMING HARNESS ===')
  console.log('Click anywhere to start (iOS Safari requires user gesture)')

  document.addEventListener('click', async () => {
    await engine.init()
    await engine.resume()

    // Load a pattern with kick on every step for easy timing verification
    const pattern = makeDefaultPattern()
    pattern.tracks[0].steps.forEach(s => { s.on = true })  // all kicks on
    engine.loadPattern(pattern)
    engine.setBpm(120)  // 125ms per 16th note — easy to measure

    let stepCount = 0
    let lastTime = performance.now()

    // Monkey-patch: intercept scheduler's onStep to log timing
    // We access the scheduler via a cast — harness-only hack
    const sched = (engine as unknown as { scheduler: { onStep: (s: number, t: number) => void } }).scheduler
    const originalOnStep = sched.onStep.bind(sched)

    sched.onStep = (step: number, time: number) => {
      const now = performance.now()
      const interval = now - lastTime
      const drift = Math.abs(interval - 125)  // expected 125ms at 120 BPM

      if (stepCount > 0) {  // skip first interval (no reference)
        const status = drift < 5 ? '✅' : drift < 15 ? '⚠️' : '❌'
        console.log(
          `Step ${String(step).padStart(2, '0')} | ` +
          `interval: ${interval.toFixed(1)}ms | ` +
          `drift: ${drift.toFixed(1)}ms ${status}`
        )
      }

      lastTime = now
      stepCount++
      originalOnStep(step, time)
    }

    engine.play()
    console.log('Playing at 120 BPM — watch for drift > 5ms')
    console.log('Click again to stop after 2 bars (32 steps)')

    let stopped = false
    document.addEventListener('click', async () => {
      if (stopped) return
      stopped = true
      engine.stop()
      console.log(`=== STOPPED after ${stepCount} steps ===`)
    }, { once: true })

  }, { once: true })
}

runHarness()
```

- [ ] **Step 2: Temporarily update index.html to load harness**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>BEATLAB Harness</title>
    <style>
      body { background: #121110; color: #FFA01E;
             font-family: monospace; font-size: 14px;
             display: flex; align-items: center; justify-content: center;
             height: 100vh; margin: 0; cursor: pointer; }
    </style>
  </head>
  <body>
    <div>Click to start timing harness — watch the console</div>
    <script type="module" src="/src/audio/harness.ts"></script>
  </body>
</html>
```

- [ ] **Step 3: Run and verify**

```bash
npm run dev
```

Open http://localhost:5173 in Chrome. Open DevTools console. Click to start.
Watch for 32 steps of output.

**Pass criteria:**
- All steps show `✅` (drift < 5ms)
- No steps show `❌` (drift > 15ms)
- A few `⚠️` on the first 2-3 steps is acceptable (warmup)

If you see consistent `❌`:
- Check that `scheduleAheadTime` (0.1s) is set correctly in Scheduler.ts
- Ensure nothing expensive is running on the main thread during the test

- [ ] **Step 4: Restore index.html to main app entry**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>BEATLAB</title>
    <link rel="stylesheet" href="/src/styles/tokens.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 5: Delete harness**

```bash
rm src/audio/harness.ts
```

- [ ] **Step 6: Final typecheck and commit**

```bash
npm run typecheck
git add -A
git commit -m "feat: Phase 0 complete — audio engine verified, harness removed"
```

---

## Phase 0 done ✅

The engine is proven. Next: `docs/plans/phase-1-sequencer-ui.md`

Opening prompt for Phase 1 session:
```
Read HANDOFF.md and CLAUDE.md.
Goal: Phase 1 — wire the React UI to the audio engine.
Build TransportBar, SequencerGrid, StepCell components.
Implement usePlayhead hook and useAudioInit hook.
Follow docs/plans/phase-1-sequencer-ui.md.
All CSS values must reference variables from src/styles/tokens.css.
```
