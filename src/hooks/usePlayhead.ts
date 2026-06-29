// usePlayhead — rAF loop that drives the sequencer playhead.
//
// Rule: this hook NEVER writes to Zustand state.
// Step position is pulled from the audio engine, not pushed through React.
// All DOM mutations are imperative — no setState, no re-renders.
//
// On each step change this hook does three things:
//   1. Writes data-step on the grid container (for CSS keying)
//   2. Positions .playhead-line and .playhead-marker via style.left
//   3. Adds .cell--flash to ON cells at the current step; animationend removes it

import { useEffect, useRef } from 'react'
import { engine } from '../audio/AudioEngine'
import { CELL_W as ROLL_CELL_W } from '../components/PianoRoll'

// Mirror of tokens.css values — update both if layout changes
const CELL_PX   = 56   // --cell-size
const CELL_GAP  =  2   // --cell-gap
const GROUP_GAP =  4   // --group-gap
const HEADER_W  = 120  // --header-w

// Pixel distance from the left edge of the cell area (after track header) to step N
function stepOffset(step: number): number {
  return step * (CELL_PX + CELL_GAP) + Math.floor(step / 4) * (GROUP_GAP - CELL_GAP)
}

// Center x of step N relative to the grid container (including header)
function playheadLeft(step: number): number {
  return HEADER_W + stepOffset(step) + CELL_PX / 2
}

// Piano roll: left edge of step N within the note-grid scroll container
function rollPlayheadLeft(step: number): number {
  return step * ROLL_CELL_W
}

interface UsePlayheadOptions {
  enabled: boolean                                   // pass store.isPlaying
  pianoRollRef?: React.RefObject<HTMLDivElement>     // the .piano-roll__playhead element
}

// Returns a ref to attach to the grid container div.
export function usePlayhead({ enabled, pianoRollRef }: UsePlayheadOptions) {
  const gridRef = useRef<HTMLDivElement>(null)
  const rafIdRef = useRef<number | null>(null)
  const lastStepRef = useRef<number>(-1)

  useEffect(() => {
    if (!enabled) {
      if (gridRef.current) {
        gridRef.current.removeAttribute('data-step')
      }
      if (pianoRollRef?.current) {
        pianoRollRef.current.style.display = 'none'
      }
      lastStepRef.current = -1
      return
    }

    if (pianoRollRef?.current) {
      pianoRollRef.current.style.display = 'block'
    }

    const tick = () => {
      const step = engine.getCurrentStep()

      if (step !== lastStepRef.current) {
        const grid = gridRef.current
        if (grid) {
          // 1. data-step for CSS
          grid.dataset.step = String(step)

          // 2. Position playhead line and marker
          const left = `${playheadLeft(step)}px`

          const line = grid.querySelector('.playhead-line') as HTMLElement | null
          if (line) line.style.left = left

          const marker = grid.querySelector('.playhead-marker') as HTMLElement | null
          if (marker) marker.style.left = left

          // 3. Flash ON cells at this step
          const onCells = grid.querySelectorAll(
            `.step-cell[data-step-index="${step}"].step-cell--on`
          )
          onCells.forEach(cell => {
            cell.classList.add('cell--flash')
            cell.addEventListener(
              'animationend',
              () => cell.classList.remove('cell--flash'),
              { once: true }
            )
          })
        }

        // 4. Piano roll playhead
        if (pianoRollRef?.current) {
          pianoRollRef.current.style.left = `${rollPlayheadLeft(step)}px`
        }

        lastStepRef.current = step
      }

      rafIdRef.current = requestAnimationFrame(tick)
    }

    rafIdRef.current = requestAnimationFrame(tick)

    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current)
        rafIdRef.current = null
      }
    }
  }, [enabled, pianoRollRef])

  return gridRef
}
