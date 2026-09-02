// WavExport — offline rendering + pure-JS WAV encoding.
// No npm packages. No React. No Zustand.
//
// Call chain:
//   renderPatternToBuffer()  → OfflineAudioContext → AudioBuffer
//   audioBufferToWav()       → ArrayBuffer (RIFF/PCM)
//   downloadWav()            → triggers browser download

import { midiNoteToRate } from './SampleBank'
import type { SampleBank } from './SampleBank'
import type { Pattern } from '../model/types'

const SAMPLE_RATE = 44100

// ── Offline render ────────────────────────────────────────────────────────────

export async function renderPatternToBuffer(
  pattern: Pattern,
  bpm: number,
  swing: number,
  bank: SampleBank,
  loops = 2,
): Promise<AudioBuffer> {
  const secondsPerStep = 60 / bpm / 4
  const totalSteps = pattern.bars * pattern.stepsPerBar
  const totalDuration = secondsPerStep * totalSteps * loops + 0.5  // +0.5s tail

  const ctx = new OfflineAudioContext(2, Math.ceil(totalDuration * SAMPLE_RATE), SAMPLE_RATE)

  let cursor = 0
  for (let loop = 0; loop < loops; loop++) {
    cursor = scheduleTrackSteps(ctx, bank, pattern, cursor, secondsPerStep, swing)
  }

  return ctx.startRendering()
}

// Renders a full song arrangement — each pattern in `arrangement` order, once through,
// concatenated back-to-back in a single offline render. Mirrors AudioEngine's song-mode
// step-scheduling logic (see AudioEngine.onStep), just replayed offline.
export async function renderArrangementToBuffer(
  patterns: Pattern[],
  arrangement: string[],
  bpm: number,
  swing: number,
  bank: SampleBank,
): Promise<AudioBuffer> {
  const secondsPerStep = 60 / bpm / 4
  const byId = new Map(patterns.map(p => [p.id, p]))
  const sequence = arrangement.map(id => byId.get(id)).filter((p): p is Pattern => !!p)
  if (sequence.length === 0) throw new Error('Empty arrangement')

  const totalSteps = sequence.reduce((sum, p) => sum + p.bars * p.stepsPerBar, 0)
  const totalDuration = secondsPerStep * totalSteps + 0.5  // +0.5s tail

  const ctx = new OfflineAudioContext(2, Math.ceil(totalDuration * SAMPLE_RATE), SAMPLE_RATE)

  let cursor = 0
  for (const pattern of sequence) {
    cursor = scheduleTrackSteps(ctx, bank, pattern, cursor, secondsPerStep, swing)
  }

  return ctx.startRendering()
}

// Schedules one full pass of `pattern`'s tracks starting at `startTime`, returns the end time.
// Shared by renderPatternToBuffer (looped) and renderArrangementToBuffer (sequenced).
function scheduleTrackSteps(
  ctx: OfflineAudioContext,
  bank: SampleBank,
  pattern: Pattern,
  startTime: number,
  secondsPerStep: number,
  swing: number,
): number {
  const totalSteps = pattern.bars * pattern.stepsPerBar

  // Compute per-step times with swing, same formula as Scheduler.advance()
  const stepTimes: number[] = []
  let t = startTime
  for (let step = 0; step < totalSteps; step++) {
    stepTimes.push(t)
    const isEven = step % 2 === 0
    const swingOffset = isEven
      ? swing * secondsPerStep * 0.3
      : -swing * secondsPerStep * 0.3
    t += secondsPerStep + swingOffset
  }

  for (let step = 0; step < totalSteps; step++) {
    const time = stepTimes[step]

    for (const track of pattern.tracks) {
      if (track.muted) continue

      if (track.type === 'step') {
        const s = track.steps[step]
        if (!s?.on) continue
        scheduleBuffer(ctx, bank, track.sampleId, time, s.velocity * track.volume, 1.0)
      } else {
        for (const note of track.notes) {
          if (note.startStep !== step) continue
          const rate = midiNoteToRate(note.pitch)
          const durSecs = note.duration * secondsPerStep
          scheduleBuffer(ctx, bank, track.sampleId, time, note.velocity * track.volume, rate, durSecs)
        }
      }
    }
  }

  return startTime + totalSteps * secondsPerStep
}

function scheduleBuffer(
  ctx: OfflineAudioContext,
  bank: SampleBank,
  sampleId: string,
  time: number,
  gain: number,
  playbackRate: number,
  duration?: number,
): void {
  // Access the underlying buffer from the bank — bank exposes buffers as readonly via getBuffer
  const buffer = bank.getBuffer(sampleId)
  if (!buffer) return

  const source = ctx.createBufferSource()
  const gainNode = ctx.createGain()

  source.buffer = buffer
  source.playbackRate.value = playbackRate
  gainNode.gain.value = Math.max(0, Math.min(1, gain))

  source.connect(gainNode)
  gainNode.connect(ctx.destination)

  source.start(time)
  if (duration !== undefined) source.stop(time + duration)
}

// ── WAV encoder — pure JS RIFF/PCM ───────────────────────────────────────────
// Spec: http://soundfile.sapp.org/doc/WaveFormat/
// 16-bit signed PCM, stereo, interleaved L/R

export function audioBufferToWav(buffer: AudioBuffer): ArrayBuffer {
  const numChannels = Math.min(buffer.numberOfChannels, 2)
  const sampleRate  = buffer.sampleRate
  const numSamples  = buffer.length
  const bitsPerSample = 16
  const blockAlign  = numChannels * (bitsPerSample / 8)
  const byteRate    = sampleRate * blockAlign
  const dataSize    = numSamples * blockAlign

  const wavBuffer   = new ArrayBuffer(44 + dataSize)
  const view        = new DataView(wavBuffer)

  // RIFF header
  writeString(view, 0, 'RIFF')
  view.setUint32(4,  36 + dataSize, true)   // ChunkSize
  writeString(view, 8, 'WAVE')

  // fmt chunk
  writeString(view, 12, 'fmt ')
  view.setUint32(16, 16, true)              // Subchunk1Size (PCM = 16)
  view.setUint16(20, 1, true)               // AudioFormat (1 = PCM)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, byteRate, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bitsPerSample, true)

  // data chunk
  writeString(view, 36, 'data')
  view.setUint32(40, dataSize, true)

  // Interleave channels and write 16-bit samples
  const channels = Array.from({ length: numChannels }, (_, i) => buffer.getChannelData(i))
  let offset = 44
  for (let i = 0; i < numSamples; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]))
      // Convert float [-1, 1] → Int16 [-32768, 32767]
      view.setInt16(offset, sample < 0 ? sample * 32768 : sample * 32767, true)
      offset += 2
    }
  }

  return wavBuffer
}

function writeString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i))
  }
}

// ── Download helper ───────────────────────────────────────────────────────────

export function downloadWav(wavBuffer: ArrayBuffer, filename: string): void {
  const blob = new Blob([wavBuffer], { type: 'audio/wav' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename.endsWith('.wav') ? filename : `${filename}.wav`
  a.click()
  URL.revokeObjectURL(url)
}
