import { useEffect, useRef } from 'react'

interface StepCellProps {
  on: boolean
  downbeat: boolean   // step index % 4 === 0
  velocity: number    // 0..1, shown as bottom bar when on
  stepIndex: number   // 0-based; written as data-step-index for flash queries
  onClick: () => void
  onVelocityEdit?: (rect: DOMRect) => void  // right-click or long-press on ON cells
}

const LONG_PRESS_MS = 500

export default function StepCell({
  on,
  downbeat,
  velocity,
  stepIndex,
  onClick,
  onVelocityEdit,
}: StepCellProps) {
  const cls = on
    ? 'step-cell step-cell--on'
    : downbeat
      ? 'step-cell step-cell--downbeat'
      : 'step-cell step-cell--off'

  // Long-press state — purely imperative, no re-render needed
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressFired = useRef(false)

  // Clear timer on unmount
  useEffect(() => () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current)
  }, [])

  const cancelLongPress = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Reset before the guard: a long-press+CLR sequence leaves this true on
    // the now-OFF cell, which would swallow the next click without resetting.
    longPressFired.current = false
    if (!on || !onVelocityEdit) return
    // Only start long-press for primary button (touch or left-click)
    if (e.button !== 0) return
    const target = e.currentTarget
    longPressTimer.current = setTimeout(() => {
      longPressFired.current = true
      onVelocityEdit(target.getBoundingClientRect())
    }, LONG_PRESS_MS)
  }

  const handlePointerUp = () => {
    cancelLongPress()
  }

  // Dragging cancels the long-press
  const handlePointerMove = (e: React.PointerEvent) => {
    if (e.buttons !== 0) cancelLongPress()
  }

  const handleClick = () => {
    // Suppress click that follows a long-press (browser fires click after pointerup)
    if (longPressFired.current) {
      longPressFired.current = false
      return
    }
    onClick()
  }

  const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!on || !onVelocityEdit) return
    e.preventDefault()
    e.stopPropagation()
    cancelLongPress()
    onVelocityEdit((e.currentTarget as HTMLElement).getBoundingClientRect())
  }

  return (
    <div
      className={cls}
      data-step-index={stepIndex}
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerMove={handlePointerMove}
      onPointerCancel={handlePointerUp}
      onContextMenu={handleContextMenu}
      role="button"
      aria-pressed={on}
    >
      {on && (
        <div className="velocity-bar" style={{ width: `${velocity * 100}%` }} />
      )}
    </div>
  )
}
