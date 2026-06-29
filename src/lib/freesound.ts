// Freesound API client — search and preview sample sounds.
// API key is stored in localStorage under FREESOUND_KEY_STORAGE.
// Free Freesound account required: https://freesound.org/apiv2/apply

export const FREESOUND_KEY_STORAGE = 'beatlab-freesound-key'

export interface FreesoundResult {
  id: number
  name: string
  username: string
  duration: number          // seconds
  previews: {
    'preview-hq-mp3': string
    'preview-lq-mp3': string
  }
  tags: string[]
}

export interface FreesoundPage {
  count: number
  next: string | null
  previous: string | null
  results: FreesoundResult[]
}

export function getFreesoundKey(): string {
  return localStorage.getItem(FREESOUND_KEY_STORAGE) ?? ''
}

export function setFreesoundKey(key: string): void {
  localStorage.setItem(FREESOUND_KEY_STORAGE, key.trim())
}

export async function searchFreesound(
  query: string,
  page = 1,
  filter?: string,
): Promise<FreesoundPage> {
  const key = getFreesoundKey()
  if (!key) throw new Error('No Freesound API key set')

  const params = new URLSearchParams({
    query,
    page: String(page),
    page_size: '15',
    fields: 'id,name,username,duration,previews,tags',
    token: key,
  })
  if (filter) params.set('filter', filter)

  const res = await fetch(`https://freesound.org/apiv2/search/text/?${params}`)
  if (!res.ok) {
    if (res.status === 401) throw new Error('Invalid API key')
    throw new Error(`Freesound error ${res.status}`)
  }
  return res.json() as Promise<FreesoundPage>
}

// Fetch and decode a preview MP3 into an AudioBuffer.
export async function fetchFreesoundPreview(
  ctx: AudioContext,
  previewUrl: string,
): Promise<AudioBuffer> {
  const res = await fetch(previewUrl)
  if (!res.ok) throw new Error(`Preview fetch failed: ${res.status}`)
  const ab = await res.arrayBuffer()
  return ctx.decodeAudioData(ab)
}
