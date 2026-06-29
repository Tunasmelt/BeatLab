export type SampleId = string

export interface Step {
  on: boolean
  velocity: number    // 0..1, default 0.8
}

export interface PianoNote {
  id: string
  pitch: number        // MIDI note 0-127, middle C = 60
  startStep: number    // 0-indexed
  duration: number     // in steps, 1.0 = one 16th note
  velocity: number     // 0..1
}

export interface StepTrack {
  id: string
  name: string
  sampleId: SampleId
  type: 'step'
  steps: Step[]        // length = stepsPerBar * bars
  volume: number       // 0..1
  muted: boolean
}

export interface NoteTrack {
  id: string
  name: string
  sampleId: SampleId
  type: 'note'
  notes: PianoNote[]
  volume: number       // 0..1
  muted: boolean
}

export type AnyTrack = StepTrack | NoteTrack

export interface Pattern {
  id: string
  name: string
  bars: number
  stepsPerBar: number
  tracks: AnyTrack[]
}

export interface ProjectState {
  bpm: number
  swing: number           // 0..1
  patterns: Pattern[]
  currentPatternId: string
  arrangement: string[]   // ordered pattern IDs for song mode (may repeat)
}

// Factory — creates a default 16-step pattern with the 808 as a NoteTrack
export function makeDefaultPattern(): Pattern {
  const makeSteps = (): Step[] =>
    Array.from({ length: 16 }, () => ({ on: false, velocity: 0.8 }))

  return {
    id: 'pattern-1',
    name: 'PATTERN 1',
    bars: 1,
    stepsPerBar: 16,
    tracks: [
      { id: 'kick',    name: 'KICK',  sampleId: 'kick',    type: 'step' as const, steps: makeSteps(), volume: 1, muted: false },
      { id: 'snare',   name: 'SNARE', sampleId: 'snare',   type: 'step' as const, steps: makeSteps(), volume: 1, muted: false },
      { id: 'hat',     name: 'HAT',   sampleId: 'hat',     type: 'step' as const, steps: makeSteps(), volume: 1, muted: false },
      { id: 'openhat', name: 'O-HAT', sampleId: 'openhat', type: 'step' as const, steps: makeSteps(), volume: 1, muted: false },
      { id: '808',     name: '808',   sampleId: '808',     type: 'note' as const, notes: [], volume: 1, muted: false },
      { id: 'perc',    name: 'PERC',  sampleId: 'perc',    type: 'step' as const, steps: makeSteps(), volume: 1, muted: false },
    ],
  }
}
