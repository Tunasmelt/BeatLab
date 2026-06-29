// useAudioInit — initialises the audio engine on mount, restores saved
// project state, and ensures the AudioContext is resumed on the first user gesture.
//
// iOS Safari rule: AudioContext cannot start without a user gesture.
// This hook adds a one-time listener on the first interaction.

import { useEffect } from 'react'
import { engine } from '../audio/AudioEngine'
import { useSequencerStore } from '../state/useSequencerStore'

export function useAudioInit() {
  const loadSavedState = useSequencerStore(s => s.loadSavedState)

  useEffect(() => {
    // Init engine then restore saved state — loadSavedState also pushes
    // the pattern into the engine so playback works immediately.
    void engine.init()
      .then(() => loadSavedState())
      .catch(err => console.error('[AudioInit]', err))

    // iOS Safari: resume AudioContext on first user interaction
    const handleFirstGesture = async () => {
      await engine.resume()
    }

    document.addEventListener('pointerdown', handleFirstGesture, { once: true })
    document.addEventListener('keydown', handleFirstGesture, { once: true })

    return () => {
      document.removeEventListener('pointerdown', handleFirstGesture)
      document.removeEventListener('keydown', handleFirstGesture)
    }
  }, []) // loadSavedState is a stable Zustand action ref — safe to omit from deps
}
