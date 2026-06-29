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

    // Shuffle: even steps get a longer interval (pushing the next odd step later),
    // odd steps get a shorter interval (pulling the next even step back on the grid).
    // Net effect: odd steps fire late, even steps stay on the beat.
    // swing=0 → straight 1:1, swing=1 → ~1.3:0.7 triplet feel
    const isCurrentEven = this.currentStep % 2 === 0
    const swingOffset = isCurrentEven
      ? this._swing * spStep * 0.3
      : -this._swing * spStep * 0.3

    this.nextNoteTime += spStep + swingOffset
    this.currentStep = (this.currentStep + 1) % this.totalSteps
  }
}
