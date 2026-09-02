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
| 5.1 | 7 UI bug fixes (grid layout, scrolling, playhead, piano roll) | ✅ Complete |
| 5.2 | 8 UI QA fixes (piano roll height, scroll sync, sticky strip, fader grid, swing reset) | ✅ Complete |
| 6 | Song mode, complete: arrangement drag-to-reorder, full-arrangement WAV export, playing-slot sync | ✅ Complete |
| 7 | Sound & kit expansion — persist Freesound samples (IndexedDB), per-track kit-piece swapping, new kit(s) | ⏳ Not started |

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
- Arrangement chips are drag-to-reorder (native HTML5 DnD, `moveArrangementSlot`)
- WAV export in song mode renders the full arrangement (each pattern once, in order) instead of looping the current pattern; single-pattern mode is unchanged (2 loops)
- Sidebar highlights the arrangement slot currently sounding during song playback (amber dot + border), independent of the pattern selected for editing
- Per-track volume fader + mute already wired end-to-end (playback and WAV export both honor `track.volume`/`track.muted`)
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
| `src/pages/WorkspacePage.tsx` | Sidebar kit strip: 7 colored squares. Arrangement chips: drag-to-reorder + playing-slot indicator |
| `public/kits/` | 7 kit dirs × 6 WAV files = 42 samples. Source: 99 Drum Samples II pack |
| `src/audio/WavExport.ts` | `scheduleTrackSteps()` — shared per-pattern scheduling used by both `renderPatternToBuffer()` (looped) and `renderArrangementToBuffer()` (sequenced, song mode) |
| `src/audio/AudioEngine.ts` | `renderSongToWav()` — full-arrangement export. `onPatternChange(patternId, slotIndex)` — slotIndex added so repeated patterns in an arrangement stay unambiguous. `songJustStarted` flag prevents the slot from advancing on the very first step-0 tick |
| `src/state/useSequencerStore.ts` | `playingSlotIndex: number \| null` — arrangement index currently sounding in song mode; set via `engine.onPatternChange`, cleared whenever playback stops |

---

## Architecture notes

- `ProjectState.arrangement: string[]` — ordered pattern IDs, may repeat, empty = single-pattern loop
- Song mode: `engine.setSong(patterns, arrangement)` called before `engine.play()`
- Custom samples: loaded into `SampleBank` under `custom-{trackId}` key; track sampleId updated to match. NOT persisted to localStorage (AudioBuffer not serializable — user must reload via Freesound on next session).
- Freesound API key stored in `localStorage` under `'beatlab-freesound-key'`. Free key at freesound.org/apiv2/apply.
- Storage migration (`migrateState()` in `storage.ts`): adds openhat (splice at index 3) and perc (push at end) to old saves missing them.

---

## Layout hierarchy (enforced)

```
WorkspacePage (100vh, flex column, overflow:hidden)
  App bar (40px, flex-shrink:0)
  Content row (flex:1, flex row, min-height:0, overflow:hidden)
    Pattern sidebar (180px, overflow:hidden)
    Main area (flex:1, flex column, min-height:0, overflow:hidden)
      App.tsx (height:100%, flex column, overflow:hidden)
        TransportBar (var(--transport-h)=56px, flex-shrink:0)
        .sequencer-area (flex:1, min-height:0, overflow-y:auto)
          .sequencer-grid (flex-shrink:0, width:100%)
            .step-number-strip (24px, position:sticky, top:0, z-index:5)
            .tracks-wrapper (position:relative, flex column, gap:4px)
              track rows × 5 (56px each, flex-shrink:0 !important)
              .track-row--note (160px, piano roll)
              track row × 1 (56px, PERC)
        FooterStrip (var(--footer-h)=36px, flex-shrink:0)
```

Piano roll: 160px tall (down from 288px), vertically scrollable inside, defaults to C3 (scrollTop=192). Keys sync scrollTop from note-grid via JS. Click coords corrected for scrollLeft/scrollTop.

## Known caveats / future work

- Custom samples (Freesound-loaded) are NOT persisted — only the track name is saved. Reload requires re-searching and re-loading from Freesound.
- Piano roll horizontal scroll not synced with step number strip (matters for bars > 1).
- Swing value restores from localStorage on load (by design). Double-click the swing thumb to reset to 0.
- App bar is in WorkspacePage.tsx, visible at /studio. Not present at / (LandingPage).
- Deleting a pattern that's in the arrangement while a song is playing doesn't re-validate `playingSlotIndex` — edge case, not expected to come up since `deletePattern` doesn't stop playback.
