# Phase 2 — Groove and Feel

## Goal
Three focused tasks: fix/verify swing, add velocity popover, confirm cell flash.

---

## Task 1 — Swing

### What already exists
- `TransportBar.tsx` → `applySwing()` calls `store.setSwing(0..1)` on pointer drag ✅
- `useSequencerStore.ts` → `setSwing` clamps and calls `engine.setSwing()` ✅
- `Scheduler.ts` → `advance()` applies a swing offset ⚠️

### Bug: swing offset direction is inverted
Current code in `Scheduler.advance()`:
```typescript
const isOffBeat = this.currentStep % 2 === 1
const swingOffset = isOffBeat ? this._swing * spStep * 0.3 : 0
```
This adds the delay *after* an odd step fires, which delays the *following even step* — backwards.

Correct shuffle timing:
- Step 0 fires at T0 (on the beat)
- Step 1 fires at T0 + spStep + Δ (pushed late = the shuffle)
- Step 2 fires at T0 + 2·spStep (back on the grid = subtract Δ from odd interval)
- Step 3 fires at T0 + 3·spStep + Δ ...

Fix: swap the condition so even steps add Δ (lengthening the even→odd interval)
and odd steps subtract Δ (shortening the odd→even interval):
```typescript
const isCurrentEven = this.currentStep % 2 === 0
const swingOffset = isCurrentEven
  ? this._swing * spStep * 0.3
  : -this._swing * spStep * 0.3
```
At max swing (1.0): even interval = 1.3×spStep, odd = 0.7×spStep — classic triplet feel.

---

## Task 2 — Velocity Popover

### Trigger
- **Right-click** on any ON cell → `e.preventDefault()` + open popover
- **Long-press (500ms)** on any ON cell (mobile/touch) → same

### Architecture
- State lives in `SequencerGrid` (local): `{ trackId, stepIndex, rect: DOMRect } | null`
- `VelocityPopover` is a separate component, rendered via `ReactDOM.createPortal` to `document.body`
  - Avoids clip-path clipping from the grid and stack-context clipping from overflow:hidden
- Positioning: `position: fixed`, centered on cell, above (flip below if < 4px top clearance)

### VelocityPopover layout (48×148px)
```
┌────────────────────────────┐  ← clip-path: var(--cut)
│  VEL                       │  ← 8px mono, --text-label
│  ┌──────────────────────┐  │
│  │                      │  │  ← slider track (6px wide, flex:1)
│  │    ████ fill         │  │     fill from bottom = velocity
│  └──────────────────────┘  │
│  088                       │  ← value 0-100 int, 11px, --accent-active
│  ┌──── CLR ─────────────┐  │  ← 36×20px, clip-path:var(--cut)
│  └──────────────────────┘  │
└────────────────────────────┘
```

### Close triggers
- Click outside (transparent fixed overlay behind popover, z:999, popover z:1000)
- `Escape` keydown
- CLR button click

### Data flow
```
onContextMenu in StepCell → SequencerGrid.handleVelocityEdit(trackId, stepIdx, rect)
  → setVelocityPopover({ trackId, stepIdx, rect })
VelocityPopover.onVelocityChange(v) → store.setVelocity(trackId, stepIdx, v)
VelocityPopover.onClear() → store.toggleStep(trackId, stepIdx) if step is ON
                           → setVelocityPopover(null)
```

---

## Task 3 — Cell Flash Verification

### How it works
`usePlayhead.ts` rAF loop, on each new step:
```typescript
grid.querySelectorAll(`.step-cell[data-step-index="${step}"].step-cell--on`)
  .forEach(cell => {
    cell.classList.add('cell--flash')
    cell.addEventListener('animationend', () => cell.classList.remove('cell--flash'), { once: true })
  })
```
`animations.css` defines `.cell--flash { animation: cell-flash 80ms ease-out 1 }`.

### Potential issues to check
1. Box-shadow in keyframes is clipped by `clip-path` — only background color change is visible (OK)
2. CSS specificity: animation overrides `.step-cell--on { background }` ✅ (animations > author styles)
3. `data-step-index` attribute is a string in DOM; `${step}` converts number to string ✅
4. If `animationend` never fires (e.g. display:none), class leaks — low risk at current durations

### Fix if flash isn't visible
Check `.cell--flash` specificity vs `.step-cell--on`. If needed, add `!important` to animation or
raise specificity with `.step-cell.cell--flash { animation: ... }`.

---

## Files changed this phase
- `src/audio/Scheduler.ts` — swing direction fix
- `src/components/StepCell.tsx` — add onVelocityEdit, contextMenu, long-press
- `src/components/VelocityPopover.tsx` — NEW
- `src/components/SequencerGrid.tsx` — velocity popover state + render
- `src/styles/grid.css` — velocity popover CSS classes
