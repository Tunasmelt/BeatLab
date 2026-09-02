import TransportBar from './TransportBar'
import SequencerGrid from './SequencerGrid'
import FooterStrip from './FooterStrip'

export default function App() {
  return (
    <div style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>
      <TransportBar />

      <div
        className="sequencer-area"
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <SequencerGrid />
      </div>

      <FooterStrip />
    </div>
  )
}
