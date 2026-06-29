// Kit manifest — maps kit IDs to sample file paths.
// Paths are relative to /public — Vite serves public/ at root.

export interface KitManifest {
  id: string
  name: string
  descriptor: string
  color: string
  samples: Record<string, string>  // sampleId → public path
}

export const KITS: KitManifest[] = [
  {
    id: 'boom-bap',
    name: 'BOOM BAP',
    descriptor: "Classic '90s NY drum break feel",
    color: '#F2741A',
    samples: {
      kick:    '/kits/boom-bap/kick.wav',
      snare:   '/kits/boom-bap/snare.wav',
      hat:     '/kits/boom-bap/hat.wav',
      openhat: '/kits/boom-bap/openhat.wav',
      '808':   '/kits/boom-bap/808.wav',
      perc:    '/kits/boom-bap/perc.wav',
    },
  },
  {
    id: 'trap',
    name: 'TRAP',
    descriptor: 'Hi-hat rolls, 808 sub, punchy snare',
    color: '#DA382A',
    samples: {
      kick:    '/kits/trap/kick.wav',
      snare:   '/kits/trap/snare.wav',
      hat:     '/kits/trap/hat.wav',
      openhat: '/kits/trap/openhat.wav',
      '808':   '/kits/trap/808.wav',
      perc:    '/kits/trap/perc.wav',
    },
  },
  {
    id: 'sp-404',
    name: 'SP-404',
    descriptor: 'Lo-fi vinyl texture, dusty samples',
    color: '#544E47',
    samples: {
      kick:    '/kits/sp-404/kick.wav',
      snare:   '/kits/sp-404/snare.wav',
      hat:     '/kits/sp-404/hat.wav',
      openhat: '/kits/sp-404/openhat.wav',
      '808':   '/kits/sp-404/808.wav',
      perc:    '/kits/sp-404/perc.wav',
    },
  },
  {
    id: 'vinyl-chop',
    name: 'VINYL CHOP',
    descriptor: 'Chopped breaks, dusty, warm',
    color: '#88867D',
    samples: {
      kick:    '/kits/vinyl-chop/kick.wav',
      snare:   '/kits/vinyl-chop/snare.wav',
      hat:     '/kits/vinyl-chop/hat.wav',
      openhat: '/kits/vinyl-chop/openhat.wav',
      '808':   '/kits/vinyl-chop/808.wav',
      perc:    '/kits/vinyl-chop/perc.wav',
    },
  },
  {
    id: 'punchy',
    name: 'PUNCHY',
    descriptor: 'Modern clean hits, stadium snap',
    color: '#FFA01E',
    samples: {
      kick:    '/kits/punchy/kick.wav',
      snare:   '/kits/punchy/snare.wav',
      hat:     '/kits/punchy/hat.wav',
      openhat: '/kits/punchy/openhat.wav',
      '808':   '/kits/punchy/808.wav',
      perc:    '/kits/punchy/perc.wav',
    },
  },
  {
    id: 'electro',
    name: 'ELECTRO',
    descriptor: '808 drum machine, digital precision',
    color: '#CEC88E',
    samples: {
      kick:    '/kits/electro/kick.wav',
      snare:   '/kits/electro/snare.wav',
      hat:     '/kits/electro/hat.wav',
      openhat: '/kits/electro/openhat.wav',
      '808':   '/kits/electro/808.wav',
      perc:    '/kits/electro/perc.wav',
    },
  },
  {
    id: 'gritty',
    name: 'GRITTY',
    descriptor: 'Distorted, heavy, aggressive texture',
    color: '#2A2825',
    samples: {
      kick:    '/kits/gritty/kick.wav',
      snare:   '/kits/gritty/snare.wav',
      hat:     '/kits/gritty/hat.wav',
      openhat: '/kits/gritty/openhat.wav',
      '808':   '/kits/gritty/808.wav',
      perc:    '/kits/gritty/perc.wav',
    },
  },
]

export const DEFAULT_KIT_ID = 'boom-bap'

export function getKit(id: string): KitManifest {
  return KITS.find(k => k.id === id) ?? KITS[0]
}
