# Phase 4 — Song Mode, WAV Export, URL Share

## Task 1 — URL Share (wire + load from URL)

**Files:** `src/state/useSequencerStore.ts`, `src/pages/WorkspacePage.tsx`

`handleShare()` already calls `encodeToUrl()` + clipboard write. Two things missing:

1. **Load from URL on startup** — `loadSavedState()` currently checks localStorage only.
   Add URL hash check FIRST: `decodeFromUrl()` → if present, load it (and clear the hash).

2. **Visual feedback** — the Share button has no confirmation that the URL was copied.
   Add a `copiedFlash` boolean state to WorkspacePage; set true on success, reset after 1.5s.
   Change button label from `⊞` to `✓` during flash.

No new files needed.

---

## Task 2 — WAV Export via OfflineAudioContext

**Files:** `src/audio/WavExport.ts` (new), `src/audio/AudioEngine.ts`, `src/pages/WorkspacePage.tsx`

### WavExport.ts

Two exported functions:

```
renderPatternToBuffer(
  pattern: Pattern,
  bpm: number,
  swing: number,
  bank: SampleBank,
  loops: number = 2,         // how many pattern loops to render
): Promise<AudioBuffer>
```

Approach:
- `secondsPerStep = 60 / bpm / 4`
- `totalSteps = pattern.bars * pattern.stepsPerBar`
- `totalDuration = secondsPerStep * totalSteps * loops`
- Create `OfflineAudioContext(2, Math.ceil(totalDuration * 44100), 44100)`
- For each loop × each step: schedule exact same logic as `AudioEngine.onStep`
  (StepTrack: check step.on; NoteTrack: fire notes at `midiNoteToRate(pitch)`)
- Swing timing: same formula as `Scheduler.advance()` — even/odd step offset
- `ctx.startRendering()` → returns AudioBuffer

```
audioBufferToWav(buffer: AudioBuffer): ArrayBuffer
```

Pure JS RIFF/WAV encoder:
- 16-bit signed PCM, stereo, 44100 Hz
- RIFF header + fmt chunk + data chunk
- Clamp float samples to [-1, 1], convert to Int16

### AudioEngine addition

```typescript
async renderToWav(loops?: number): Promise<ArrayBuffer | null>
```

Guards if `this.pattern` or `this.bank` is null. Calls `renderPatternToBuffer`, then `audioBufferToWav`.

### WorkspacePage

- `handleExport()` currently calls `exportToFile()` (downloads .beat.json)
- Change: split into two — hold the ↓ button to get .beat.json, click for WAV
  OR: add a separate WAV button. Simplest: make the Export `↓` button trigger WAV, and add a second JSON `{}` button.
- Show a loading state on the button during the ~1–3s render

---

## Task 3 — Pattern chaining (multi-pattern store + song arrangement)

**Files:** `src/model/types.ts`, `src/state/useSequencerStore.ts`, `src/pages/WorkspacePage.tsx`, `src/audio/AudioEngine.ts`, `src/lib/storage.ts`

### types.ts additions

```typescript
export interface Arrangement {
  slots: string[]   // pattern IDs in order, can repeat; empty = loop single pattern
}
```

No change to `Pattern` or `ProjectState` needed — `ProjectState.patterns[]` already holds the list.
Add `arrangement: Arrangement` to `ProjectState`.

### Store additions

New state:
```typescript
patterns: Pattern[]           // all patterns (currently always length 1)
currentPatternId: string      // which pattern is in the editor
arrangement: string[]         // ordered pattern IDs for song mode
isSongMode: boolean           // when true, engine plays arrangement in order
```

New actions:
```typescript
addPattern: () => void                     // clone current or make default; assign new id
deletePattern: (id: string) => void        // removes from patterns + arrangement
selectPattern: (id: string) => void        // switches editor to that pattern; loadPattern to engine
renamePattern: (id: string, name: string) => void
addToArrangement: (patternId: string) => void
removeFromArrangement: (slotIndex: number) => void
reorderArrangement: (from: number, to: number) => void
toggleSongMode: () => void
```

`persist()` updated to save `{ bpm, swing, patterns, currentPatternId, arrangement }`.
`loadSavedState()` restores all of the above.

### Engine additions

```typescript
// Song mode: engine holds all patterns + arrangement, advances on loop boundary
setSong(patterns: Pattern[], arrangement: string[]): void
// Engine tracks: private songPatterns, private songArrangement, private songSlot
// onStep() step === 0 && songMode → advance to next slot, deep-clone next pattern
```

Add `onPatternChange?: (patternId: string) => void` callback so the store can sync
`currentPatternId` display to whichever pattern is playing.

### WorkspacePage sidebar

- Map `patterns` from store into sidebar rows
- Active row = `currentPatternId`
- Click inactive row → `selectPattern(id)`
- Click `+` → `addPattern()`
- Long-press or right-click → delete

Song mode zone:
- When `isSongMode` is true, show arrangement slots as drag-able pills
- Toggle SONG MODE collapser becomes a real toggle
- During song mode playback, highlight the playing slot

---

## Sequence

1. Task 1 — URL share load + copy feedback  → `typecheck`
2. Task 2 — WavExport.ts + ↓ button         → `typecheck`
3. Task 3 — Multi-pattern store             → `typecheck`
4. Task 3b — Engine song mode               → `typecheck`
5. Task 3c — WorkspacePage sidebar + arrangement UI → `typecheck`
6. Final: `npm run build` must be 0 errors

---

## Non-negotiable rules in scope

- Engine never imports React or Zustand
- OfflineAudioContext render is triggered by button click — not inside useEffect
- Song mode step advance: detected by the engine's existing `onStep(step=0)` boundary
- WAV encoder: pure TypeScript, no npm package
- CSS values from tokens.css — no hardcoded colours in any new UI
