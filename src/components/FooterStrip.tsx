import { useSequencerStore } from '../state/useSequencerStore'

const BAR_OPTIONS = [1, 2, 4] as const
type BarCount = typeof BAR_OPTIONS[number]

export default function FooterStrip() {
  const pattern = useSequencerStore(s => s.pattern)
  const setBars = useSequencerStore(s => s.setBars)

  return (
    <div className="footer-strip">
      <span className="footer-pattern-name">{pattern.name}</span>

      <span className="footer-bars-label">BARS</span>
      <div className="footer-bar-selectors">
        {BAR_OPTIONS.map((n: BarCount) => (
          <button
            key={n}
            className={`bar-btn${pattern.bars === n ? ' bar-btn--active' : ''}`}
            onClick={() => setBars(n)}
            aria-label={`${n} bar${n > 1 ? 's' : ''}`}
          >
            {n}
          </button>
        ))}
      </div>

      <span className="footer-resolution">1/16</span>
    </div>
  )
}
