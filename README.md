# BEATLAB

A sample-accurate drum machine and 808 sequencer that runs entirely in your browser. No plugins, no installs, no account — just beats.

BEATLAB is a browser-native beat maker built on the raw Web Audio API (no Tone.js, no audio middleware). It targets producers who know MPC, SP-404, and FL Studio workflows and want a tool that respects the craft: tight, sample-accurate timing; a real 808 with pitch glide; multi-pattern song arrangement; and zero backend — everything lives in the URL, a JSON file, or your browser's local storage.

![BEATLAB hero](docs/screenshots/landing-hero.png)

## Features

- **16-step sequencer** — 6 tracks (Kick, Snare, Hat, Open Hat, 808, Perc), per-step velocity, swing
- **808 piano roll** — click to place notes, drag to move/resize, real pitch glide between legato notes
- **7 drum kits** — Boom Bap, Trap, SP-404, Vinyl Chop, Punchy, Electro, Gritty — swap instantly, each with its own kick/snare/hat/open-hat/808/perc
- **Freesound integration** — search and load one-shot samples from [freesound.org](https://freesound.org) directly onto any track
- **Song mode** — chain patterns into a full arrangement with drag-to-reorder, and export the whole song (not just one loop)
- **Per-track mixer** — volume fader and mute per track, honored in both playback and export
- **No account, no cloud** — export a `.wav`, export a `.beat.json` project file, or copy a shareable URL that encodes the entire project
- **Sample-accurate timing** — scheduled against the Web Audio hardware clock, not `setTimeout`, so nothing drifts

## Screenshots

| Landing | Kit showcase |
|---|---|
| ![Landing hero](docs/screenshots/landing-hero.png) | ![Kit showcase](docs/screenshots/landing-kits.png) |

**The studio** — sequencer grid, piano roll, and mixer:

![BEATLAB studio](docs/screenshots/studio.png)

## Getting started

```bash
npm install
npm run dev       # http://localhost:5173
```

Other commands:

```bash
npm run build      # typecheck + production build
npm run preview    # preview the production build
npm run typecheck  # tsc --noEmit
```

## Stack

- **Vite + React 18 + TypeScript** (strict)
- **Zustand** for UI state — the audio engine is never stored in React/Zustand state
- **Vanilla Web Audio API** — no audio library; `src/audio/AudioEngine.ts` is a framework-free singleton
- No backend, no database — persistence is localStorage, a downloadable JSON file, or a base64 URL hash

## Architecture

Three rules the codebase holds to (see [CLAUDE.md](CLAUDE.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full detail):

1. `src/audio/` never imports React or Zustand — the engine is a pure TypeScript singleton.
2. Commands flow **down**: UI → store actions → engine methods. The engine never reaches back into React.
3. The live playhead is **pulled** every animation frame from the engine, never pushed through Zustand — keeping step-accurate timing off the render loop.

## Project status

See [HANDOFF.md](HANDOFF.md) for the current phase map, what's implemented, and known caveats.

## License

MIT — see [LICENSE](LICENSE).
