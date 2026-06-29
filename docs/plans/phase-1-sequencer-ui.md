# Phase 1 — Sequencer UI Implementation Plan

**Goal:** Wire the React UI to the audio engine. Build the full beat-maker shell: transport, grid, step cells, footer. All values from tokens.css. Playhead via rAF + DOM mutation, never React state.

---

## Architecture decisions

### Component tree
```
WorkspacePage
  useAudioInit()           ← already exists, calls engine.init() on mount
  AppBar                   ← existing placeholder, untouched
  PatternSidebar           ← existing placeholder, untouched
  App                      ← REPLACED: TransportBar + SequencerGrid + FooterStrip
    TransportBar           ← new
    SequencerGrid          ← new (holds gridRef from usePlayhead)
      StepNumberStrip      ← inline in SequencerGrid
        PlayheadMarker     ← conditional DOM node, positioned by usePlayhead RAF
      TrackRow × 4        ← inline in SequencerGrid
        TrackHeader        ← inline (name, M button, volume fader)
        CellGroup × 4     ← inline
          StepCell × 4    ← new component
      PlayheadLine         ← conditional DOM node, positioned by usePlayhead RAF
    FooterStrip            ← new
```

### Playhead — imperative DOM only
- `usePlayhead` runs an rAF loop when `enabled=true`
- Each tick: reads `engine.getCurrentStep()`, compares to `lastStepRef`
- On step change → 3 imperative DOM mutations (no React state):
  1. `gridEl.dataset.step = String(step)` — CSS can key off this
  2. `.playhead-line` and `.playhead-marker` `style.left` updated
  3. `.step-cell[data-step-index="N"].step-cell--on` elements get `cell--flash` class added; `animationend` removes it

### Playhead position formula
```
// Derived from tokens.css: cell=56px, cell-gap=2px, group-gap=4px
CELL_PX   = 56   // --cell-size
CELL_GAP  =  2   // --cell-gap
GROUP_GAP =  4   // --group-gap
HEADER_W  = 120  // --header-w

stepOffset(N) = N * (CELL_PX + CELL_GAP) + Math.floor(N/4) * (GROUP_GAP - CELL_GAP)
             = N * 58 + Math.floor(N/4) * 2

playheadLeft(N) = HEADER_W + stepOffset(N) + CELL_PX / 2
               = 120 + N * 58 + Math.floor(N/4) * 2 + 28
```

Verified: N=0→148, N=4→148+4*58+2+0=380, N=15→120+15*58+3*2+28=1064.

### Cell flash — animationend pattern
```typescript
// In usePlayhead tick, when step changes:
const onCells = gridEl.querySelectorAll(
  `.step-cell[data-step-index="${step}"].step-cell--on`
)
onCells.forEach(cell => {
  cell.classList.add('cell--flash')
  cell.addEventListener('animationend', () => cell.classList.remove('cell--flash'), { once: true })
})
```

### TAP tempo
- `tapTimesRef: useRef<number[]>([])` — last 4 tap timestamps
- Reset if gap > 2000ms since last tap
- Average last N-1 intervals → BPM

### Swing drag
- `onPointerDown` → `setPointerCapture` → `pointermove`
- Computes 0..1 from clientX relative to track rect

### Volume fader drag
- Same pattern as swing — inline in SequencerGrid track header section

### setBars store action
- Resizes steps arrays (extend with defaults, or trim)
- Calls `engine.loadPattern(newPattern)` immediately
- Bars options: 1 | 2 | 4

---

## Task list

### Task 1: Extend usePlayhead
- Add `CELL_PX/CELL_GAP/GROUP_GAP/HEADER_W` constants
- Add `stepOffset()` helper
- In tick: position `.playhead-line`, position `.playhead-marker`, flash ON cells
- In stopped cleanup: clear `data-step`, no additional DOM changes needed (elements removed by React)

### Task 2: Create StepCell.tsx
- Props: `on`, `downbeat`, `velocity`, `stepIndex`, `onClick`
- CSS class: `step-cell--on` | `step-cell--downbeat` | `step-cell--off`
- `data-step-index` attribute for flash queries
- Velocity bar: `<div class="velocity-bar" style={{ width: `${v*100}%` }}>`

### Task 3: Create SequencerGrid.tsx
- Reads: `pattern`, `isPlaying` from store
- Actions: `toggleStep`, `toggleMute`, `setTrackVolume`
- `gridRef = usePlayhead({ enabled: isPlaying })`
- Step number strip: 4 groups of 4, numbers 1–16
- Conditional `<div class="playhead-marker">` inside strip
- Track rows: header (name, M btn, volume fader) + 4 cell-groups
- Conditional `<div class="playhead-line">` at end of grid
- Volume fader: pointerdown + capture + pointermove

### Task 4: Create TransportBar.tsx
- BPM block: bpm-btn(−) + bpm-well + bpm-btn(+) + tap-btn
- play-btn (toggles play--playing / play--stopped)
- swing-control: swing-track + swing-thumb + swing-value
- kit-selector: click cycles KITS[], shows kit-indicators

### Task 5: Create FooterStrip.tsx
- Pattern name (from store)
- Bars selector: buttons 1/2/4, calls `setBars`
- Resolution label: "1/16" (static)

### Task 6: Add setBars to store
- Add `setBars: (bars: 1 | 2 | 4) => void` to interface + implementation

### Task 7: Replace App.tsx
- Stack: `<TransportBar>` + scrollable grid wrapper + `<FooterStrip>`

### Task 8: typecheck
- `npm run typecheck` — must be 0 errors before done

---

## File checklist
- [ ] `src/hooks/usePlayhead.ts` — extended
- [ ] `src/components/StepCell.tsx` — new
- [ ] `src/components/SequencerGrid.tsx` — new
- [ ] `src/components/TransportBar.tsx` — new
- [ ] `src/components/FooterStrip.tsx` — new
- [ ] `src/state/useSequencerStore.ts` — setBars added
- [ ] `src/components/App.tsx` — placeholder replaced
