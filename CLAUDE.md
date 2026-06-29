# BEATLAB — Claude Code Workspace

## Stack
- Vite + React 18 + TypeScript (strict)
- Zustand — UI state only, never audio objects
- Vanilla Web Audio API — no Tone.js
- CSS custom properties from `src/styles/tokens.css`
- No backend, no database, no external state

## Architecture (3 golden rules)
1. `src/audio/` never imports React or Zustand — engine is a pure TS singleton
2. Commands flow DOWN: UI → store actions → engine methods
3. Playhead is PULLED via `requestAnimationFrame`, never pushed through store state

## Key files
- `docs/ARCHITECTURE.md` — read before touching any audio code
- `docs/DESIGN_SYSTEM.md` — read before touching any component CSS
- `src/audio/AudioEngine.ts` — singleton, only public surface the store touches
- `src/state/useSequencerStore.ts` — Zustand store, all UI state lives here
- `src/styles/tokens.css` — single source of truth for all design values
- `HANDOFF.md` — read this at the start of every new session

## Commands
```bash
npm run dev      # Vite dev server — http://localhost:5173
npm run build    # TypeScript check + production build
npm run preview  # Preview production build
npm run typecheck # tsc --noEmit (run before every commit)
```

## Non-negotiable rules
- NEVER trigger audio inside a React useEffect
- NEVER create AudioBufferSourceNode and hold a reference — they are fire-and-forget
- NEVER put currentStep (the live playing step) into Zustand state
- ALWAYS call engine.resume() on the first user gesture (iOS Safari)
- ALWAYS decode samples once at load — never fetch on play
- CSS values must come from tokens.css variables — no hardcoded hex or px

## Phase map
- Phase 0 — AudioEngine.ts (scheduler + sample bank), proven with console.log
- Phase 1 — Sequencer Grid UI wired to store + engine
- Phase 2 — Swing, velocity, humanization
- Phase 3 — Piano roll + 808 pitch/glide
- Phase 4 — Song mode, export, URL share

## Context hygiene
- Compact after each phase completes
- Write HANDOFF.md before ending any session > 30 min
- Never paste full files into chat — reference by path:line
- Keep sessions scoped to one phase at a time
