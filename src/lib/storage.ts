// lib/storage.ts — pattern persistence, no database required.
//
// Four strategies, all using plain serializable ProjectState:
//   1. localStorage autosave — writes on every edit
//   2. Export — downloads .beat.json
//   3. Import — reads uploaded .beat.json
//   4. URL share — base64 encodes state into URL hash

import { type ProjectState } from '../model/types'

const STORAGE_KEY = 'beatlab-project'

// ── Autosave ──────────────────────────────────────────────

export function saveToLocal(state: ProjectState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (err) {
    console.warn('[Storage] localStorage save failed:', err)
  }
}

export function loadFromLocal(): ProjectState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const state = JSON.parse(raw) as ProjectState
    return migrateState(state)
  } catch (err) {
    console.warn('[Storage] localStorage load failed:', err)
    return null
  }
}

// Migrate saves from before Phase 3/4/5 that may lack newer fields.
// Phase 3: added type discriminant to tracks (step/note), 808 → NoteTrack
// Phase 4: added arrangement[] and currentPatternId to ProjectState
// Phase 5: added openhat + perc tracks (6 tracks total)
function migrateState(state: ProjectState): ProjectState {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = state as any
  s.arrangement ??= []
  s.currentPatternId ??= state.patterns?.[0]?.id ?? 'pattern-1'

  for (const pattern of state.patterns ?? []) {
    for (const track of pattern.tracks ?? []) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const t = track as any
      if (!t.type) {
        // Phase 3 migration: add type discriminant
        if (t.id === '808') {
          t.type = 'note'
          t.notes = []
          delete t.steps
        } else {
          t.type = 'step'
          t.steps ??= []
        }
      }
    }

    // Phase 5 migration: add openhat and perc if missing
    const ids = new Set((pattern.tracks ?? []).map((t: { id: string }) => t.id))
    const stepsLen = (pattern.tracks.find((t: { type: string }) => t.type === 'step') as { steps?: unknown[] } | undefined)?.steps?.length ?? 16

    if (!ids.has('openhat')) {
      pattern.tracks.splice(3, 0, {
        id: 'openhat', name: 'O-HAT', sampleId: 'openhat',
        type: 'step', steps: Array.from({ length: stepsLen }, () => ({ on: false, velocity: 0.8 })),
        volume: 1, muted: false,
      } as import('../model/types').StepTrack)
    }
    if (!ids.has('perc')) {
      pattern.tracks.push({
        id: 'perc', name: 'PERC', sampleId: 'perc',
        type: 'step', steps: Array.from({ length: stepsLen }, () => ({ on: false, velocity: 0.8 })),
        volume: 1, muted: false,
      } as import('../model/types').StepTrack)
    }
  }
  return state
}

// ── Export / Import ───────────────────────────────────────

export function exportToFile(state: ProjectState): void {
  const json = JSON.stringify(state, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${state.patterns[0]?.name ?? 'beat'}.beat.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function importFromFile(): Promise<ProjectState> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json,.beat.json'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) { reject(new Error('No file selected')); return }
      try {
        const text = await file.text()
        const state = JSON.parse(text) as ProjectState
        resolve(state)
      } catch {
        reject(new Error('Invalid beat file'))
      }
    }
    input.click()
  })
}

// ── URL share ─────────────────────────────────────────────

export function encodeToUrl(state: ProjectState): string {
  const json = JSON.stringify(state)
  const encoded = btoa(encodeURIComponent(json))
  return `${window.location.origin}${window.location.pathname}#b=${encoded}`
}

export function decodeFromUrl(): ProjectState | null {
  try {
    const hash = window.location.hash
    if (!hash.startsWith('#b=')) return null
    const encoded = hash.slice(3)
    const json = decodeURIComponent(atob(encoded))
    return JSON.parse(json) as ProjectState
  } catch (err) {
    console.warn('[Storage] URL decode failed:', err)
    return null
  }
}
