# BEATLAB — Session Handoff

> Update this file at the end of every session. Read it at the start of every session.

---

## Phase map

| Phase | Description | Status |
|-------|-------------|--------|
| 0 | Audio engine — scheduler + sample bank, timing proved | ✅ Complete |
| 1 | Step sequencer UI wired to store + engine | ✅ Complete |
| 2 | Swing, velocity, cell flash, localStorage autosave | ✅ Complete |
| 3 | Piano roll, pitched 808, glide | ✅ Complete |
| 4 | Song mode, WAV export, URL share | ✅ Complete |
| 5 | 7 kits with 6 tracks, Freesound API integration | ✅ Complete |

---

## What works right now

- Full beat maker: 6 step tracks (KICK, SNARE, HAT, O-HAT, PERC) + piano roll (808)
- **7 drum kits**: boom-bap, trap, sp-404, vinyl-chop, punchy, electro, gritty — each with 6 samples (kick/snare/hat/openhat/808/perc)
- **Kit selector**: 7 colored squares in sidebar; TransportBar shows colored square + dropdown with name + descriptor
- **Freesound integration**: FS button on every track header opens a 240px slide-in panel; search, preview (MP3), and load samples from freesound.org. Requires free API key from freesound.org stored in localStorage.
- 808 notes play at correct MIDI pitch with linear glide between legato notes
- Piano roll: click to add, right-click to delete, drag to move, drag resize handle
- **URL share**: Share button (⊞) copies a base64 URL to clipboard; button flashes ✓ for 1.5s
- **WAV export**: renders 2 loops offline, downloads 16-bit stereo PCM WAV
- **Multi-pattern song mode**: pattern sidebar, arrangement zone, song mode toggle
- Production build: 229 kB JS / 21 kB CSS

---

## Key files

| File | Notes |
|------|-------|
| `src/model/kits.ts` | 7-kit manifest with `color`, `descriptor`, 6 sample slots each |
| `src/model/types.ts` | `makeDefaultPattern()` now returns 6 tracks (added openhat + perc) |
| `src/audio/SampleBank.ts` | `loadBuffer(sampleId, buffer)` added for custom samples |
| `src/audio/AudioEngine.ts` | `loadCustomSample(trackId, buffer)` — stores under `custom-{trackId}` |
| `src/state/useSequencerStore.ts` | `loadCustomSample(trackId, buffer, name)` action — updates track name |
| `src/lib/storage.ts` | Migration adds openhat + perc to old 4-track saves |
| `src/lib/freesound.ts` | `searchFreesound()`, `fetchFreesoundPreview()`, API key in localStorage |
| `src/components/FreesoundPanel.tsx` | Slide-in panel: API key input, search, filter chips, results, pagination |
| `src/styles/freesound.css` | FreesoundPanel styles — all tokens.css variables |
| `src/components/SequencerGrid.tsx` | FS button on every TrackHeader → opens FreesoundPanel |
| `src/components/TransportBar.tsx` | Kit selector: colored squares + dropdown with name/descriptor |
| `src/pages/WorkspacePage.tsx` | Sidebar kit strip: 7 colored squares |
| `public/kits/` | 7 kit dirs × 6 WAV files = 42 samples. Source: 99 Drum Samples II pack |

---

## Architecture notes

- `ProjectState.arrangement: string[]` — ordered pattern IDs, may repeat, empty = single-pattern loop
- Song mode: `engine.setSong(patterns, arrangement)` called before `engine.play()`
- Custom samples: loaded into `SampleBank` under `custom-{trackId}` key; track sampleId updated to match. NOT persisted to localStorage (AudioBuffer not serializable — user must reload via Freesound on next session).
- Freesound API key stored in `localStorage` under `'beatlab-freesound-key'`. Free key at freesound.org/apiv2/apply.
- Storage migration (`migrateState()` in `storage.ts`): adds openhat (splice at index 3) and perc (push at end) to old saves missing them.

---

## Known caveats / future work

- Custom samples (Freesound-loaded) are NOT persisted — only the track name is saved. Reload requires re-searching and re-loading from Freesound.
- Song mode `onPatternChange` callback wired in engine but not consumed by the store — sidebar doesn't highlight the currently playing slot during song playback.
- WAV export uses the current pattern only (not the arrangement).
- Arrangement has no drag-to-reorder UI (only add/remove). `moveArrangementSlot` action in store awaits a drag-handle UI.
- Piano roll horizontal scroll not synced with step number strip (matters for bars > 1).
- No git repo initialised. Run `git init && git add -A && git commit -m "initial"` to start version control.
