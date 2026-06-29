// SampleBank — owns all AudioBuffer instances.
// Rule: decode ONCE, trigger many times.
// Rule: NEVER hold a reference to AudioBufferSourceNode after .start()
// Exception: glideNodes — 808 source is retained to ramp playbackRate into the next note.

interface GlideNode {
  source: AudioBufferSourceNode
  gain: GainNode
  startedAt: number
}

export class SampleBank {
  private buffers = new Map<string, AudioBuffer>()
  private ctx: AudioContext
  // sampleId → active node for glide (808 only — one voice per sample)
  readonly glideNodes = new Map<string, GlideNode>()

  constructor(ctx: AudioContext) {
    this.ctx = ctx
  }

  // Load and decode all samples from a manifest.
  // Call once at startup or on kit switch. Awaitable.
  async load(manifest: Record<string, string>): Promise<void> {
    const entries = Object.entries(manifest)

    await Promise.all(
      entries.map(async ([sampleId, path]) => {
        try {
          const response = await fetch(path)
          if (!response.ok) {
            console.warn(`[SampleBank] Failed to fetch ${path}: ${response.status}`)
            return
          }
          const arrayBuffer = await response.arrayBuffer()
          const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer)
          this.buffers.set(sampleId, audioBuffer)
          console.log(`[SampleBank] Loaded: ${sampleId} (${audioBuffer.duration.toFixed(3)}s)`)
        } catch (err) {
          console.error(`[SampleBank] Error loading ${sampleId}:`, err)
        }
      })
    )

    console.log(`[SampleBank] Loaded ${this.buffers.size}/${entries.length} samples`)
  }

  // Fire a one-shot sample at a precise AudioContext time.
  // Creates a fresh source node — intentionally disposable.
  trigger(
    sampleId: string,
    time: number,
    velocity: number,
    playbackRate = 1.0,
    duration?: number,
  ): void {
    const buffer = this.buffers.get(sampleId)
    if (!buffer) {
      console.warn(`[SampleBank] No buffer for: ${sampleId}`)
      return
    }

    // Each trigger creates disposable nodes — this is correct Web Audio design
    const source = this.ctx.createBufferSource()
    const gain = this.ctx.createGain()

    source.buffer = buffer
    source.playbackRate.value = playbackRate
    gain.gain.value = Math.max(0, Math.min(1, velocity))

    source.connect(gain)
    gain.connect(this.ctx.destination)

    // Schedule at precise audio clock time — NOT Date.now(), NOT performance.now()
    source.start(time)
    if (duration !== undefined) {
      source.stop(time + duration)
    }

    // Nodes are garbage-collected automatically after onended fires
    // Do NOT store source or gain references — this is intentional
  }

  // Trigger an 808 note with pitch glide from the previous note's rate.
  // The source node is retained in glideNodes so the next call can ramp into it.
  triggerWithGlide(
    sampleId: string,
    time: number,
    velocity: number,
    targetRate: number,
    duration: number,
    glideTime: number,   // seconds — 0 = hard retrigger
  ): void {
    const buffer = this.buffers.get(sampleId)
    if (!buffer) return

    const prev = this.glideNodes.get(sampleId)

    if (prev && glideTime > 0) {
      // Glide: ramp the existing source to the new pitch instead of retriggering
      prev.source.playbackRate.cancelScheduledValues(time)
      prev.source.playbackRate.setValueAtTime(prev.source.playbackRate.value, time)
      prev.source.playbackRate.linearRampToValueAtTime(targetRate, time + glideTime)
      // Reschedule stop
      prev.source.stop(time + duration)
      // Update entry
      this.glideNodes.set(sampleId, { ...prev, startedAt: time })
      return
    }

    // Hard retrigger — stop old source, start fresh
    if (prev) {
      try { prev.source.stop(time) } catch { /* already stopped */ }
      this.glideNodes.delete(sampleId)
    }

    const source = this.ctx.createBufferSource()
    const gain = this.ctx.createGain()

    source.buffer = buffer
    source.playbackRate.value = targetRate
    gain.gain.value = Math.max(0, Math.min(1, velocity))

    source.connect(gain)
    gain.connect(this.ctx.destination)
    source.start(time)
    source.stop(time + duration)

    source.onended = () => {
      const entry = this.glideNodes.get(sampleId)
      if (entry?.source === source) this.glideNodes.delete(sampleId)
    }

    this.glideNodes.set(sampleId, { source, gain, startedAt: time })
  }

  // Register a pre-decoded AudioBuffer directly (e.g. from Freesound preview).
  loadBuffer(sampleId: string, buffer: AudioBuffer): void {
    this.buffers.set(sampleId, buffer)
  }

  getBuffer(sampleId: string): AudioBuffer | undefined {
    return this.buffers.get(sampleId)
  }

  has(sampleId: string): boolean {
    return this.buffers.has(sampleId)
  }

  clear(): void {
    this.buffers.clear()
    this.glideNodes.clear()
  }
}

// ── Pitch utilities ───────────────────────────────────────────────────────────

export function semitonesToRate(semitones: number): number {
  return Math.pow(2, semitones / 12)
}

// Middle C (MIDI 60) = rate 1.0 (original pitch of sample)
export function midiNoteToRate(midiNote: number): number {
  return Math.pow(2, (midiNote - 60) / 12)
}
