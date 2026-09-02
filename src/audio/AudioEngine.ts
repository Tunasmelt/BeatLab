// AudioEngine — orchestrator and sole public surface.
// The Zustand store ONLY calls methods on this class.
// This file NEVER imports React or Zustand.

import { SampleBank, midiNoteToRate } from './SampleBank'
import { Scheduler } from './Scheduler'
import { renderPatternToBuffer, renderArrangementToBuffer, audioBufferToWav } from './WavExport'
import { type Pattern, type AnyTrack, type PianoNote } from '../model/types'
import { getKit, DEFAULT_KIT_ID } from '../model/kits'

class AudioEngine {
  private ctx: AudioContext | null = null
  private bank: SampleBank | null = null
  private scheduler: Scheduler | null = null

  // Engine's own copy of the pattern — decoupled from store
  private pattern: Pattern | null = null
  private kitId = DEFAULT_KIT_ID

  // Kept in sync with the store's bpm — needed for secondsPerStep in onStep
  private _bpm = 90

  // Glide detection — track the scheduled end time and rate of the last 808 note
  // so consecutive notes can glide rather than retrigger
  private lastNoteEndByTrack = new Map<string, number>()    // trackId → audio time
  private lastNoteRateByTrack = new Map<string, number>()   // trackId → playbackRate

  // Song mode — when set, the engine advances through the arrangement on each loop boundary
  private songPatterns: Pattern[] = []
  private songArrangement: string[] = []
  private songSlot = 0
  private songMode = false
  // True for the first step-0 tick after setSong() — that tick is slot 0 starting,
  // not a loop boundary, so onStep must not advance the slot on it.
  private songJustStarted = false

  // Called by store when the playing pattern changes in song mode — slotIndex is the
  // arrangement index (not patternId) so repeated patterns in the arrangement stay unambiguous
  onPatternChange: ((patternId: string, slotIndex: number) => void) | null = null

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
    this.lastNoteEndByTrack.clear()
    this.lastNoteRateByTrack.clear()
    this.songMode = false
    this.songSlot = 0
    this.songJustStarted = false
  }

  setBpm(bpm: number): void {
    this._bpm = bpm
    this.scheduler?.setBpm(bpm)
  }

  setSwing(amount: number): void {
    this.scheduler?.setSwing(amount)
  }

  // ── Pattern editing ────────────────────────────────────

  // Song mode — call before play(). Engine will advance through slots on loop boundary.
  setSong(patterns: Pattern[], arrangement: string[]): void {
    this.songPatterns = patterns.map(p => JSON.parse(JSON.stringify(p)) as Pattern)
    this.songArrangement = [...arrangement]
    this.songSlot = 0
    this.songMode = arrangement.length > 0
    this.songJustStarted = this.songMode

    if (this.songMode) {
      const firstId = arrangement[0]
      const first = this.songPatterns.find(p => p.id === firstId)
      if (first) this.loadPattern(first)
    }
  }

  loadPattern(pattern: Pattern): void {
    // Deep clone so engine's copy is independent of store's copy
    this.pattern = JSON.parse(JSON.stringify(pattern)) as Pattern
    this.scheduler?.setTotalSteps(pattern.stepsPerBar * pattern.bars)
  }

  toggleStep(trackId: string, stepIndex: number): void {
    const track = this.getTrack(trackId)
    if (!track || track.type !== 'step') return
    track.steps[stepIndex].on = !track.steps[stepIndex].on
  }

  setStepVelocity(trackId: string, stepIndex: number, velocity: number): void {
    const track = this.getTrack(trackId)
    if (!track || track.type !== 'step') return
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

  // ── Note editing (NoteTrack only) ─────────────────────

  addNote(trackId: string, note: PianoNote): void {
    const track = this.getTrack(trackId)
    if (!track || track.type !== 'note') return
    track.notes.push({ ...note })
  }

  removeNote(trackId: string, noteId: string): void {
    const track = this.getTrack(trackId)
    if (!track || track.type !== 'note') return
    track.notes = track.notes.filter(n => n.id !== noteId)
  }

  updateNote(trackId: string, noteId: string, updates: Partial<PianoNote>): void {
    const track = this.getTrack(trackId)
    if (!track || track.type !== 'note') return
    const idx = track.notes.findIndex(n => n.id === noteId)
    if (idx === -1) return
    track.notes[idx] = { ...track.notes[idx], ...updates }
  }

  // ── Kit loading ────────────────────────────────────────

  async loadKit(kitId: string): Promise<void> {
    if (!this.bank || !this.ctx) return
    this.kitId = kitId
    const kit = getKit(kitId)
    await this.bank.load(kit.samples)
  }

  // ── Custom sample loading (Freesound) ─────────────────────

  loadCustomSample(trackId: string, buffer: AudioBuffer): void {
    if (!this.bank) return
    const customId = `custom-${trackId}`
    this.bank.loadBuffer(customId, buffer)
    const track = this.getTrack(trackId)
    if (track) track.sampleId = customId
  }

  // ── WAV export ─────────────────────────────────────────────

  async renderToWav(loops = 2): Promise<ArrayBuffer | null> {
    if (!this.pattern || !this.bank) return null
    const buffer = await renderPatternToBuffer(
      this.pattern, this._bpm, this.scheduler?.swing ?? 0, this.bank, loops
    )
    return audioBufferToWav(buffer)
  }

  // Renders the full arrangement (each pattern once, in order) instead of looping one pattern.
  async renderSongToWav(patterns: Pattern[], arrangement: string[]): Promise<ArrayBuffer | null> {
    if (!this.bank || arrangement.length === 0) return null
    const buffer = await renderArrangementToBuffer(
      patterns, arrangement, this._bpm, this.scheduler?.swing ?? 0, this.bank
    )
    return audioBufferToWav(buffer)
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

    // Song mode: on the first step of each new loop, advance to the next arrangement slot.
    // Skip the very first step-0 tick — that's slot 0 starting, not a loop boundary.
    if (this.songMode && step === 0) {
      if (this.songJustStarted) {
        this.songJustStarted = false
      } else {
        this.songSlot = (this.songSlot + 1) % this.songArrangement.length
        const nextId = this.songArrangement[this.songSlot]
        const next = this.songPatterns.find(p => p.id === nextId)
        if (next) {
          this.pattern = JSON.parse(JSON.stringify(next)) as Pattern
          this.scheduler?.setTotalSteps(next.stepsPerBar * next.bars)
          this.onPatternChange?.(nextId, this.songSlot)
        }
      }
    }

    const secondsPerStep = 60 / this._bpm / 4

    for (const track of this.pattern.tracks) {
      if (track.muted) continue

      if (track.type === 'step') {
        const s = track.steps[step]
        if (!s?.on) continue
        this.bank.trigger(track.sampleId, time, s.velocity * track.volume)
      } else {
        // NoteTrack — play all notes starting on this step with glide support
        for (const note of track.notes) {
          if (note.startStep !== step) continue
          const rate = midiNoteToRate(note.pitch)
          const durSecs = note.duration * secondsPerStep

          const lastEnd  = this.lastNoteEndByTrack.get(track.id) ?? -1
          const lastRate = this.lastNoteRateByTrack.get(track.id) ?? rate

          // Glide if: previous note is still sounding (lastEnd >= time) and pitch differs
          const isLegato = lastEnd >= time
          const glideTime = (isLegato && lastRate !== rate) ? Math.min(durSecs * 0.5, 0.08) : 0

          this.bank.triggerWithGlide(
            track.sampleId, time,
            note.velocity * track.volume,
            rate,
            durSecs,
            glideTime,
          )

          this.lastNoteEndByTrack.set(track.id, time + durSecs)
          this.lastNoteRateByTrack.set(track.id, rate)
        }
      }
    }
  }

  private getTrack(trackId: string): AnyTrack | undefined {
    return this.pattern?.tracks.find(t => t.id === trackId)
  }
}

// Singleton — import this everywhere, never construct directly
export const engine = new AudioEngine()
