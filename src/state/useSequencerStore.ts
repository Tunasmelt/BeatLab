// Zustand store — render state + actions.
// Rule: every mutating action does TWO things:
//   1. Update store state (triggers React re-render)
//   2. Call the matching engine method (updates playback)
//
// Rule: currentStep (the live playing step) NEVER lives here.
//   It is read from engine.getCurrentStep() via usePlayhead rAF loop.

import { create } from 'zustand'
import { engine } from '../audio/AudioEngine'
import {
  makeDefaultPattern,
  type Pattern,
  type ProjectState,
  type PianoNote,
  type AnyTrack,
} from '../model/types'
import { DEFAULT_KIT_ID } from '../model/kits'
import { saveToLocal, loadFromLocal, decodeFromUrl } from '../lib/storage'

interface SequencerStore {
  // ── Render state ──────────────────────────────────────
  bpm: number
  swing: number          // 0..1
  isPlaying: boolean     // low-frequency — NOT the live step position
  patterns: Pattern[]    // all patterns in the project
  currentPatternId: string
  pattern: Pattern       // derived: patterns.find(p => p.id === currentPatternId)
  arrangement: string[]  // ordered pattern IDs for song mode
  isSongMode: boolean
  playingSlotIndex: number | null  // arrangement index currently sounding in song mode, else null
  currentKitId: string
  isLoading: boolean     // true while samples are decoding

  // ── Transport ─────────────────────────────────────────
  initAudio: () => Promise<void>
  togglePlay: () => Promise<void>
  setBpm: (bpm: number) => void
  setSwing: (amount: number) => void

  // ── Step editing ──────────────────────────────────────
  toggleStep: (trackId: string, stepIndex: number) => void
  setVelocity: (trackId: string, stepIndex: number, v: number) => void
  setTrackVolume: (trackId: string, volume: number) => void
  toggleMute: (trackId: string) => void
  setBars: (bars: 1 | 2 | 4) => void

  // ── Note editing ──────────────────────────────────────
  addNote: (trackId: string, note: PianoNote) => void
  removeNote: (trackId: string, noteId: string) => void
  updateNote: (trackId: string, noteId: string, updates: Partial<PianoNote>) => void

  // ── Pattern management ────────────────────────────────
  selectPattern: (id: string) => void
  addPattern: () => void
  deletePattern: (id: string) => void
  renamePattern: (id: string, name: string) => void

  // ── Arrangement (song mode) ───────────────────────────
  addToArrangement: (patternId: string) => void
  removeFromArrangement: (slotIndex: number) => void
  moveArrangementSlot: (from: number, to: number) => void
  toggleSongMode: () => void

  // ── Kit + project ─────────────────────────────────────
  loadKit: (kitId: string) => Promise<void>
  loadCustomSample: (trackId: string, buffer: AudioBuffer, name: string) => void
  resetPattern: () => void
  loadSavedState: () => void
}

// ── Helpers ────────────────────────────────────────────

const DEFAULT_PATTERN = makeDefaultPattern()

// Guard against concurrent togglePlay calls
let _playToggling = false

function persist(state: Pick<SequencerStore, 'bpm' | 'swing' | 'patterns' | 'currentPatternId' | 'arrangement'>): void {
  const { bpm, swing, patterns, currentPatternId, arrangement } = state
  saveToLocal({ bpm, swing, patterns, currentPatternId, arrangement } satisfies ProjectState)
}

// Derive the active pattern from the patterns array
function activePattern(patterns: Pattern[], id: string): Pattern {
  return patterns.find(p => p.id === id) ?? patterns[0]
}

// Apply a track mutation to a pattern in the patterns array
function mutateTracks(
  patterns: Pattern[],
  patternId: string,
  fn: (tracks: AnyTrack[]) => AnyTrack[],
): Pattern[] {
  return patterns.map(p =>
    p.id === patternId ? { ...p, tracks: fn(p.tracks) } : p
  )
}

// ── Store ──────────────────────────────────────────────

export const useSequencerStore = create<SequencerStore>((set, get) => ({
  // ── Initial state ──────────────────────────────────────
  bpm: 90,
  swing: 0,
  isPlaying: false,
  patterns: [DEFAULT_PATTERN],
  currentPatternId: DEFAULT_PATTERN.id,
  pattern: DEFAULT_PATTERN,
  arrangement: [],
  isSongMode: false,
  playingSlotIndex: null,
  currentKitId: DEFAULT_KIT_ID,
  isLoading: false,

  // ── Transport ──────────────────────────────────────────

  initAudio: async () => {
    set({ isLoading: true })
    try {
      await engine.init()
      const { pattern, bpm, swing } = get()
      engine.loadPattern(pattern)
      engine.setBpm(bpm)
      engine.setSwing(swing)
    } catch (err) {
      console.error('[Store] Audio init failed:', err)
    } finally {
      set({ isLoading: false })
    }
  },

  togglePlay: async () => {
    if (_playToggling) return
    _playToggling = true
    try {
      const { isPlaying, isSongMode, patterns, arrangement } = get()
      if (!isPlaying) {
        await engine.resume()
        const songActive = isSongMode && arrangement.length > 0
        if (songActive) {
          engine.setSong(patterns, arrangement)
        }
        engine.play()
        set({ isPlaying: true, playingSlotIndex: songActive ? 0 : null })
      } else {
        engine.stop()
        set({ isPlaying: false, playingSlotIndex: null })
      }
    } finally {
      _playToggling = false
    }
  },

  setBpm: (rawBpm) => {
    const clamped = Math.max(40, Math.min(200, rawBpm))
    set({ bpm: clamped })
    engine.setBpm(clamped)
    persist(get())
  },

  setSwing: (amount) => {
    const clamped = Math.max(0, Math.min(1, amount))
    set({ swing: clamped })
    engine.setSwing(clamped)
    persist(get())
  },

  // ── Step editing ───────────────────────────────────────

  toggleStep: (trackId, stepIndex) => {
    set((state) => {
      const patterns = mutateTracks(state.patterns, state.currentPatternId, tracks =>
        tracks.map(track => {
          if (track.id !== trackId || track.type !== 'step') return track
          const steps = track.steps.map((s, i) => i === stepIndex ? { ...s, on: !s.on } : s)
          return { ...track, steps }
        })
      )
      return { patterns, pattern: activePattern(patterns, state.currentPatternId) }
    })
    engine.toggleStep(trackId, stepIndex)
    persist(get())
  },

  setVelocity: (trackId, stepIndex, v) => {
    const velocity = Math.max(0, Math.min(1, v))
    set((state) => {
      const patterns = mutateTracks(state.patterns, state.currentPatternId, tracks =>
        tracks.map(track => {
          if (track.id !== trackId || track.type !== 'step') return track
          const steps = track.steps.map((s, i) => i === stepIndex ? { ...s, velocity } : s)
          return { ...track, steps }
        })
      )
      return { patterns, pattern: activePattern(patterns, state.currentPatternId) }
    })
    engine.setStepVelocity(trackId, stepIndex, velocity)
    persist(get())
  },

  setTrackVolume: (trackId, volume) => {
    const v = Math.max(0, Math.min(1, volume))
    set((state) => {
      const patterns = mutateTracks(state.patterns, state.currentPatternId, tracks =>
        tracks.map(track => track.id === trackId ? { ...track, volume: v } : track)
      )
      return { patterns, pattern: activePattern(patterns, state.currentPatternId) }
    })
    engine.setTrackVolume(trackId, v)
    persist(get())
  },

  toggleMute: (trackId) => {
    set((state) => {
      const patterns = mutateTracks(state.patterns, state.currentPatternId, tracks =>
        tracks.map(track => {
          if (track.id !== trackId) return track
          const muted = !track.muted
          engine.setTrackMuted(trackId, muted)
          return { ...track, muted }
        })
      )
      return { patterns, pattern: activePattern(patterns, state.currentPatternId) }
    })
    persist(get())
  },

  setBars: (bars) => {
    set((state) => {
      const stepsNeeded = bars * state.pattern.stepsPerBar
      const patterns = mutateTracks(state.patterns, state.currentPatternId, tracks =>
        tracks.map(track => {
          if (track.type !== 'step') return track
          const steps = Array.from({ length: stepsNeeded }, (_, i) =>
            track.steps[i] ?? { on: false, velocity: 0.8 }
          )
          return { ...track, steps }
        })
      )
      const updatedPattern = activePattern(patterns, state.currentPatternId)
      const patternsWithBars = patterns.map(p =>
        p.id === state.currentPatternId ? { ...updatedPattern, bars } : p
      )
      const finalPattern = activePattern(patternsWithBars, state.currentPatternId)
      engine.loadPattern(finalPattern)
      return { patterns: patternsWithBars, pattern: finalPattern }
    })
  },

  // ── Note editing ───────────────────────────────────────

  addNote: (trackId, note) => {
    set((state) => {
      const patterns = mutateTracks(state.patterns, state.currentPatternId, tracks =>
        tracks.map(track => {
          if (track.id !== trackId || track.type !== 'note') return track
          return { ...track, notes: [...track.notes, note] }
        })
      )
      return { patterns, pattern: activePattern(patterns, state.currentPatternId) }
    })
    engine.addNote(trackId, note)
    persist(get())
  },

  removeNote: (trackId, noteId) => {
    set((state) => {
      const patterns = mutateTracks(state.patterns, state.currentPatternId, tracks =>
        tracks.map(track => {
          if (track.id !== trackId || track.type !== 'note') return track
          return { ...track, notes: track.notes.filter(n => n.id !== noteId) }
        })
      )
      return { patterns, pattern: activePattern(patterns, state.currentPatternId) }
    })
    engine.removeNote(trackId, noteId)
    persist(get())
  },

  updateNote: (trackId, noteId, updates) => {
    set((state) => {
      const patterns = mutateTracks(state.patterns, state.currentPatternId, tracks =>
        tracks.map(track => {
          if (track.id !== trackId || track.type !== 'note') return track
          const notes = track.notes.map(n => n.id === noteId ? { ...n, ...updates } : n)
          return { ...track, notes }
        })
      )
      return { patterns, pattern: activePattern(patterns, state.currentPatternId) }
    })
    engine.updateNote(trackId, noteId, updates)
    persist(get())
  },

  // ── Pattern management ─────────────────────────────────

  selectPattern: (id) => {
    const { patterns, isPlaying } = get()
    const p = patterns.find(pat => pat.id === id)
    if (!p) return
    if (isPlaying) engine.stop()
    engine.loadPattern(p)
    set({ currentPatternId: id, pattern: p, isPlaying: false, playingSlotIndex: null })
    persist(get())
  },

  addPattern: () => {
    const { patterns } = get()
    const newPattern = makeDefaultPattern()
    // Give it a unique id and name
    const num = patterns.length + 1
    newPattern.id   = `pattern-${crypto.randomUUID()}`
    newPattern.name = `PATTERN ${num}`
    const updated = [...patterns, newPattern]
    engine.loadPattern(newPattern)
    set({ patterns: updated, currentPatternId: newPattern.id, pattern: newPattern })
    persist(get())
  },

  deletePattern: (id) => {
    const { patterns, currentPatternId, arrangement } = get()
    if (patterns.length <= 1) return   // never delete last pattern
    const updated = patterns.filter(p => p.id !== id)
    const newArrangement = arrangement.filter(pid => pid !== id)
    const newCurrentId = currentPatternId === id ? updated[0].id : currentPatternId
    const newPattern = activePattern(updated, newCurrentId)
    engine.loadPattern(newPattern)
    set({
      patterns: updated,
      currentPatternId: newCurrentId,
      pattern: newPattern,
      arrangement: newArrangement,
    })
    persist(get())
  },

  renamePattern: (id, name) => {
    set((state) => {
      const patterns = state.patterns.map(p => p.id === id ? { ...p, name } : p)
      return { patterns, pattern: activePattern(patterns, state.currentPatternId) }
    })
    persist(get())
  },

  // ── Arrangement ────────────────────────────────────────

  addToArrangement: (patternId) => {
    set((state) => ({ arrangement: [...state.arrangement, patternId] }))
    persist(get())
  },

  removeFromArrangement: (slotIndex) => {
    set((state) => ({
      arrangement: state.arrangement.filter((_, i) => i !== slotIndex),
    }))
    persist(get())
  },

  moveArrangementSlot: (from, to) => {
    set((state) => {
      const arr = [...state.arrangement]
      const [item] = arr.splice(from, 1)
      arr.splice(to, 0, item)
      return { arrangement: arr }
    })
    persist(get())
  },

  toggleSongMode: () => {
    const { isSongMode, isPlaying } = get()
    if (isPlaying) engine.stop()
    set({ isSongMode: !isSongMode, isPlaying: false, playingSlotIndex: null })
  },

  // ── Kit ────────────────────────────────────────────────

  loadKit: async (kitId) => {
    set({ isLoading: true })
    try {
      await engine.loadKit(kitId)
      set({ currentKitId: kitId })
    } catch (err) {
      console.error('[Store] Kit load failed:', err)
    } finally {
      set({ isLoading: false })
    }
  },

  loadCustomSample: (trackId, buffer, name) => {
    engine.loadCustomSample(trackId, buffer)
    const label = name.slice(0, 6).toUpperCase()
    set((state) => {
      const patterns = mutateTracks(state.patterns, state.currentPatternId, tracks =>
        tracks.map(t => t.id === trackId ? { ...t, name: label } : t)
      )
      return { patterns, pattern: activePattern(patterns, state.currentPatternId) }
    })
    persist(get())
  },

  resetPattern: () => {
    const { isPlaying } = get()
    if (isPlaying) engine.stop()
    const pattern = makeDefaultPattern()
    engine.loadPattern(pattern)
    set({
      patterns: [pattern],
      currentPatternId: pattern.id,
      pattern,
      arrangement: [],
      isSongMode: false,
      isPlaying: false,
      playingSlotIndex: null,
    })
    persist(get())
  },

  // ── Restore state ──────────────────────────────────────

  // URL hash takes priority over localStorage. Called after engine.init() resolves.
  loadSavedState: () => {
    const s = get()
    const fromUrl = decodeFromUrl()
    const saved = fromUrl ?? loadFromLocal()

    if (fromUrl) {
      history.replaceState(null, '', window.location.pathname)
    }

    if (!saved || !saved.patterns?.[0]) {
      engine.loadPattern(s.pattern)
      engine.setBpm(s.bpm)
      engine.setSwing(s.swing)
      return
    }

    const currentId = saved.currentPatternId ?? saved.patterns[0].id
    const pattern = activePattern(saved.patterns, currentId)
    set({
      bpm: saved.bpm,
      swing: saved.swing,
      patterns: saved.patterns,
      currentPatternId: currentId,
      pattern,
      arrangement: saved.arrangement ?? [],
    })
    engine.setBpm(saved.bpm)
    engine.setSwing(saved.swing)
    engine.loadPattern(pattern)
    console.log('[Store] Restored saved state', fromUrl ? '(from URL)' : '(from localStorage)')
  },
}))

// Song mode advances patterns from inside the scheduler's onStep callback (audio thread
// timing, not React) — the engine reports back here so the sidebar can highlight the
// currently-sounding arrangement slot without currentPatternId (the editing selection) moving.
engine.onPatternChange = (_patternId, slotIndex) => {
  useSequencerStore.setState({ playingSlotIndex: slotIndex })
}
