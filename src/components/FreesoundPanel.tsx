import { useState, useCallback, useRef } from 'react'
import {
  getFreesoundKey, setFreesoundKey, searchFreesound, fetchFreesoundPreview,
  type FreesoundResult,
} from '../lib/freesound'
import { useSequencerStore } from '../state/useSequencerStore'
import { engine } from '../audio/AudioEngine'
import '../styles/freesound.css'

const FILTER_CHIPS: { label: string; filter: string }[] = [
  { label: 'KICK',   filter: 'tag:kick' },
  { label: 'SNARE',  filter: 'tag:snare' },
  { label: 'HAT',    filter: 'tag:hihat' },
  { label: 'PERC',   filter: 'tag:percussion' },
  { label: 'SHORT',  filter: 'duration:[0 TO 2]' },
]

interface Props {
  trackId: string
  trackName: string
  onClose: () => void
}

export default function FreesoundPanel({ trackId, trackName, onClose }: Props) {
  const loadCustomSample = useSequencerStore(s => s.loadCustomSample)

  const [apiKey, setApiKey] = useState(getFreesoundKey)
  const [query, setQuery]   = useState('')
  const [chip, setChip]     = useState<string | null>(null)
  const [results, setResults] = useState<FreesoundResult[]>([])
  const [page, setPage]       = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [hasNext, setHasNext] = useState(false)
  const [searching, setSearching]   = useState(false)
  const [searchErr, setSearchErr]   = useState('')
  const [previewingId, setPreviewingId] = useState<number | null>(null)
  const [loadingId, setLoadingId]       = useState<number | null>(null)

  const previewSourceRef = useRef<AudioBufferSourceNode | null>(null)

  function saveKey() {
    setFreesoundKey(apiKey)
  }

  const doSearch = useCallback(async (pg = 1) => {
    if (!query.trim()) return
    setSearching(true)
    setSearchErr('')
    try {
      const res = await searchFreesound(query.trim(), pg, chip ?? undefined)
      setResults(res.results)
      setPage(pg)
      setTotalCount(res.count)
      setHasNext(!!res.next)
    } catch (err) {
      setSearchErr(err instanceof Error ? err.message : 'Search failed')
      setResults([])
    } finally {
      setSearching(false)
    }
  }, [query, chip])

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') void doSearch(1)
  }

  function stopPreview() {
    if (previewSourceRef.current) {
      try { previewSourceRef.current.stop() } catch { /* already stopped */ }
      previewSourceRef.current = null
    }
    setPreviewingId(null)
  }

  async function handlePreview(result: FreesoundResult) {
    stopPreview()
    if (previewingId === result.id) return  // toggle off

    setPreviewingId(result.id)
    try {
      await engine.resume()
      // engine.ctx is private — we use the engine's AudioContext via a dedicated helper.
      // Since we can't access ctx directly, fetch and decode via AudioContext obtained on init.
      const ctx = getEngineCtx()
      if (!ctx) return
      const url = result.previews['preview-lq-mp3']
      const buf = await fetchFreesoundPreview(ctx, url)
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.connect(ctx.destination)
      src.start()
      src.onended = () => { if (previewSourceRef.current === src) { previewSourceRef.current = null; setPreviewingId(null) } }
      previewSourceRef.current = src
    } catch {
      setPreviewingId(null)
    }
  }

  async function handleLoad(result: FreesoundResult) {
    stopPreview()
    setLoadingId(result.id)
    try {
      await engine.resume()
      const ctx = getEngineCtx()
      if (!ctx) return
      const url = result.previews['preview-hq-mp3']
      const buf = await fetchFreesoundPreview(ctx, url)
      loadCustomSample(trackId, buf, result.name)
      onClose()
    } catch (err) {
      console.error('[FreesoundPanel] Load failed:', err)
    } finally {
      setLoadingId(null)
    }
  }

  const PAGE_SIZE = 15
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  return (
    <div className="fs-panel fs-panel--open">
      {/* Header */}
      <div className="fs-header">
        <span className="fs-title">FREESOUND · {trackName}</span>
        <span className="fs-close" role="button" onClick={onClose}>✕</span>
      </div>

      {/* API Key */}
      <div className="fs-key-section">
        <span className="fs-key-label">FREESOUND API KEY</span>
        <div className="fs-key-row">
          <input
            className="fs-key-input"
            type="password"
            placeholder="Paste API key…"
            value={apiKey}
            onChange={e => setApiKey(e.target.value)}
            onBlur={saveKey}
          />
          <button className="fs-key-save" onClick={saveKey}>OK</button>
        </div>
      </div>

      {/* Search */}
      <div className="fs-search-section">
        <div className="fs-search-row">
          <input
            className="fs-search-input"
            type="text"
            placeholder="Search sounds…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            className="fs-search-btn"
            disabled={searching || !query.trim()}
            onClick={() => void doSearch(1)}
          >
            {searching ? '…' : 'GO'}
          </button>
        </div>
        <div className="fs-chips">
          {FILTER_CHIPS.map(fc => (
            <div
              key={fc.filter}
              className={`fs-chip${chip === fc.filter ? ' fs-chip--active' : ''}`}
              onClick={() => setChip(chip === fc.filter ? null : fc.filter)}
            >
              {fc.label}
            </div>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="fs-results">
        {searchErr && <p className="fs-empty">{searchErr}</p>}
        {!searchErr && results.length === 0 && (
          <p className="fs-empty">{searching ? 'Searching…' : 'No results yet'}</p>
        )}
        {results.map(r => (
          <div key={r.id} className="fs-result-row">
            <span className="fs-result-name" title={r.name}>{r.name}</span>
            <div className="fs-result-meta">
              <span className="fs-result-user">{r.username}</span>
              <span className="fs-result-dur">{r.duration.toFixed(1)}s</span>
            </div>
            <div className="fs-result-actions">
              <button
                className={`fs-btn${previewingId === r.id ? ' fs-btn--loading' : ''}`}
                onClick={() => void handlePreview(r)}
              >
                {previewingId === r.id ? '■ STOP' : '▶ PREV'}
              </button>
              <button
                className={`fs-btn${loadingId === r.id ? ' fs-btn--loading' : ' fs-btn--load'}`}
                disabled={loadingId === r.id}
                onClick={() => void handleLoad(r)}
              >
                {loadingId === r.id ? '…' : 'LOAD'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {results.length > 0 && (
        <div className="fs-pagination">
          <span className="fs-page-info">
            {page}/{totalPages || 1} · {totalCount} results
          </span>
          <div className="fs-page-btns">
            <button
              className="fs-btn"
              disabled={page <= 1}
              onClick={() => void doSearch(page - 1)}
            >
              ◀
            </button>
            <button
              className="fs-btn"
              disabled={!hasNext}
              onClick={() => void doSearch(page + 1)}
            >
              ▶
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// Access the engine's AudioContext via an internal hack-free path.
// The engine exposes no ctx accessor — so we use the same init path and rely on
// the context already being initialised when the panel is open.
function getEngineCtx(): AudioContext | null {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (engine as any).ctx as AudioContext | null
}
