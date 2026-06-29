import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

const POPOVER_W = 48
const POPOVER_H = 148
const GAP       = 6   // px gap between cell and popover

interface VelocityPopoverProps {
  rect: DOMRect        // cell's bounding rect (from getBoundingClientRect)
  velocity: number     // 0..1
  onVelocityChange: (v: number) => void
  onClear: () => void
  onClose: () => void
}

export default function VelocityPopover({
  rect,
  velocity,
  onVelocityChange,
  onClear,
  onClose,
}: VelocityPopoverProps) {
  const sliderTrackRef = useRef<HTMLDivElement>(null)
  const onCloseRef     = useRef(onClose)
  onCloseRef.current   = onClose

  // Escape key closes the popover
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  // Position: above cell centered; flip below if not enough space
  const left = Math.round(rect.left + rect.width / 2 - POPOVER_W / 2)
  const topAbove = rect.top - POPOVER_H - GAP
  const top = topAbove >= 4 ? topAbove : rect.bottom + GAP

  // Slider pointer capture drag
  const handleSliderDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    applyDrag(e)
  }
  const handleSliderMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons === 0) return
    applyDrag(e)
  }
  const applyDrag = (e: React.PointerEvent) => {
    const track = sliderTrackRef.current
    if (!track) return
    const r = track.getBoundingClientRect()
    // top of track = velocity 1, bottom = velocity 0
    const v = 1 - Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))
    onVelocityChange(v)
  }

  const handleClear = () => {
    onClear()
    onClose()
  }

  const pct = `${Math.round(velocity * 100)}%`

  const content = (
    <>
      {/* Click-outside catcher */}
      <div className="vel-overlay" onPointerDown={onClose} />

      {/* Popover panel */}
      <div
        className="vel-popover"
        style={{ left, top }}
        onPointerDown={e => e.stopPropagation()}  // don't let overlay see this
      >
        <span className="vel-popover__label">VEL</span>

        <div
          ref={sliderTrackRef}
          className="vel-slider-track"
          onPointerDown={handleSliderDown}
          onPointerMove={handleSliderMove}
        >
          <div className="vel-slider-fill" style={{ height: pct }} />
          <div className="vel-slider-thumb" style={{ bottom: pct }} />
        </div>

        <span className="vel-popover__value">
          {String(Math.round(velocity * 100)).padStart(3, '0')}
        </span>

        <button className="vel-clr-btn" onClick={handleClear}>
          CLR
        </button>
      </div>
    </>
  )

  return createPortal(content, document.body)
}
