import { Fragment, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import '../styles/landing.css'

// Non-standard bevel sizes — only when var(--cut)'s 10px doesn't fit
const CUT_LG = 'polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%)'
const CUT_SM = 'polygon(0 0, calc(100% - 7px) 0, 100% 7px, 100% 100%, 0 100%)'

// ── Mini grid — decorative hero preview, not wired to engine ──
const DEMO_ON: { [track: string]: Set<number> } = {
  KICK:  new Set([0, 4, 8, 12]),
  SNARE: new Set([4, 12]),
  HAT:   new Set([1, 3, 5, 7, 9, 11, 13, 15]),
  '808': new Set([0]),
}
const DEMO_TRACKS = [
  { name: 'KICK',  muted: false },
  { name: 'SNARE', muted: false },
  { name: 'HAT',   muted: true  },
  { name: '808',   muted: false },
]
const GROUPS  = [0, 4, 8, 12]
const OFFSETS = [0, 1, 2, 3]
const ACTIVE_STEP = 4   // step 05 shown as current in the hero preview

// ── Kit cards ──────────────────────────────────────────────────
const KIT_CARDS = [
  { name: 'BOOM BAP',   topBg: 'var(--accent-primary)', dotBg: 'var(--accent-active)', dotGlow: '0 0 5px rgba(255,160,30,.9)', desc: "Classic '90s NY drum break feel" },
  { name: 'TRAP',       topBg: 'var(--accent-stop)',    dotBg: 'var(--accent-active)', dotGlow: undefined,                      desc: 'Hi-hat rolls, 808 sub, punchy snare' },
  { name: 'SP-404',     topBg: 'var(--accent-muted)',   dotBg: 'var(--border-hairline)', dotGlow: undefined,                    desc: 'Lo-fi vinyl texture, dusty samples' },
  { name: 'VINYL CHOP', topBg: 'var(--text-label)',     dotBg: 'var(--border-hairline)', dotGlow: undefined,                    desc: 'Chopped breaks, dusty, warm' },
  { name: 'PUNCHY',     topBg: 'var(--accent-active)',  dotBg: 'var(--surface-app)',   dotGlow: undefined,                      desc: 'Modern clean hits, stadium snap' },
  { name: 'ELECTRO',    topBg: 'var(--text-value)',     dotBg: 'var(--border-hairline)', dotGlow: undefined,                    desc: '808 drum machine, digital precision' },
  { name: 'GRITTY',     topBg: 'var(--text-muted)',     dotBg: 'var(--surface-app)',   dotGlow: undefined,                      desc: 'Distorted, heavy, aggressive texture' },
]

// ── Proof token labels in CTA section ──────────────────────────
const PROOF_TOKENS = ['WEB AUDIO API', 'NO PLUGINS', 'SAMPLE-ACCURATE'] as const

export default function LandingPage() {
  const navigate = useNavigate()

  // Fade-in when sections enter the viewport
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) entry.target.classList.add('section--visible')
        })
      },
      { threshold: 0.1 }
    )
    document.querySelectorAll('.fade-section').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  return (
    <div className="landing-page">

      {/* ══ NAV — 48px sticky ══════════════════════════════════ */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 100,
        height: '48px', background: 'var(--surface-panel)',
        borderBottom: '1px solid var(--border-hairline)',
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', padding: '0 48px',
      }}>
        <span style={{
          fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
          fontSize: '14px', letterSpacing: '.2em', color: 'var(--text-display)',
        }}>
          BEATLAB
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '36px' }}>
          <span className="landing-nav-link">HOW IT WORKS</span>
          <span className="landing-nav-link">KITS</span>

          <div
            role="button"
            onClick={() => navigate('/studio')}
            style={{
              position: 'relative', width: '130px', height: '36px',
              background: 'var(--accent-primary)', clipPath: 'var(--cut)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <span style={{
              fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
              fontSize: '11px', letterSpacing: '.08em', color: 'var(--surface-app)',
              whiteSpace: 'nowrap',
            }}>
              OPEN STUDIO →
            </span>
            <span className="cut-dot" style={{
              top: '3px', right: '3px', width: '5px', height: '5px',
              background: 'var(--accent-active)',
              boxShadow: '0 0 5px rgba(255,160,30,.95)',
            }} />
          </div>
        </div>
      </nav>

      {/* ══ HERO — full viewport ════════════════════════════════ */}
      <section style={{
        minHeight: 'calc(100vh - 48px)', display: 'flex', alignItems: 'center',
        padding: '0 48px', background: 'var(--surface-app)',
        position: 'relative', overflow: 'hidden',
      }}>

        {/* Left 45% — text + CTAs */}
        <div style={{
          width: '45%', flexShrink: 0,
          display: 'flex', flexDirection: 'column',
          gap: '28px', paddingRight: '48px',
        }}>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '10px',
            letterSpacing: '.32em', color: 'var(--text-label)', lineHeight: 1,
          }}>
            BROWSER-NATIVE · NO DOWNLOAD · FREE
          </span>

          <div style={{
            fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
            fontSize: '72px', lineHeight: 1.0, color: 'var(--text-display)',
            letterSpacing: '-.01em',
          }}>
            Make{' '}
            <span style={{
              textDecorationLine: 'underline',
              textDecorationColor: 'var(--accent-primary)',
              textDecorationThickness: '3px',
              textUnderlineOffset: '5px',
            }}>
              beats
            </span>
            .<br />Right here.
          </div>

          <p style={{
            margin: 0, fontFamily: 'var(--font-ui)', fontSize: '17px',
            color: 'var(--text-label)', lineHeight: 1.65, maxWidth: '420px',
          }}>
            A sample-accurate drum machine and 808 sequencer that runs in your
            browser. No plugins. No installs. Just beats.
          </p>

          {/* CTAs */}
          <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
            <div
              role="button"
              onClick={() => navigate('/studio')}
              style={{
                position: 'relative', width: '210px', height: '52px',
                background: 'var(--accent-primary)', clipPath: CUT_LG,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', overflow: 'hidden',
              }}
            >
              <span style={{
                fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
                fontSize: '12px', letterSpacing: '.06em', color: 'var(--surface-app)',
                whiteSpace: 'nowrap',
              }}>
                START MAKING BEATS →
              </span>
              <span className="cut-dot" style={{
                top: '4px', right: '4px', width: '5px', height: '5px',
                background: 'var(--accent-active)',
                boxShadow: '0 0 6px rgba(255,160,30,.95)',
              }} />
            </div>

            <div
              role="button"
              style={{
                position: 'relative', width: '180px', height: '52px',
                background: 'var(--surface-app)',
                border: '1px solid var(--border-hairline)', clipPath: CUT_LG,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'default',
              }}
            >
              <span style={{
                fontFamily: 'var(--font-ui)', fontWeight: 500, fontSize: '13px',
                letterSpacing: '.1em', color: 'var(--text-label)', whiteSpace: 'nowrap',
              }}>
                WATCH DEMO ▶
              </span>
              <span className="cut-dot" style={{
                top: '4px', right: '4px', width: '5px', height: '5px',
                background: 'var(--border-hairline)',
              }} />
            </div>
          </div>

          {/* Proof line */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <span style={{ width: '28px', height: '1px', background: 'var(--border-hairline)' }} />
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: '9px',
              letterSpacing: '.22em', color: 'var(--text-muted)',
            }}>
              NO ACCOUNT REQUIRED
            </span>
          </div>
        </div>

        {/* Right 55% — mini sequencer preview */}
        <div style={{
          width: '55%', flexShrink: 0, position: 'relative',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          paddingLeft: '40px',
        }}>
          {/* Ambient amber glow */}
          <div style={{
            position: 'absolute', width: '560px', height: '320px',
            background: 'radial-gradient(ellipse at 50% 60%, rgba(242,116,26,.07) 0%, transparent 68%)',
            pointerEvents: 'none', zIndex: 0,
          }} />

          {/* Mini sequencer frame */}
          <div style={{
            position: 'relative', zIndex: 1,
            border: '1px solid var(--border-hairline)',
            background: 'var(--surface-panel)',
            padding: '16px 14px 14px',
          }}>

            {/* Step number strip */}
            <div style={{
              display: 'flex', height: '18px', alignItems: 'center',
              marginBottom: '3px', marginLeft: '63px',
            }}>
              {GROUPS.map(groupStart => (
                <div key={groupStart} style={{ display: 'flex', gap: '1px', marginRight: '3px' }}>
                  {OFFSETS.map(offset => {
                    const stepIdx = groupStart + offset
                    return (
                      <div key={stepIdx} style={{
                        width: '30px', textAlign: 'center',
                        fontFamily: 'var(--font-mono)', fontSize: '8px', lineHeight: 1,
                        color: stepIdx === ACTIVE_STEP ? 'var(--accent-active)' : 'var(--text-muted)',
                      }}>
                        {String(stepIdx + 1).padStart(2, '0')}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>

            {/* Track rows */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {DEMO_TRACKS.map(track => (
                <div key={track.name} style={{
                  display: 'flex', height: '30px', gap: '3px',
                  opacity: track.muted ? 0.42 : 1,
                }}>
                  {/* Track label */}
                  <div style={{
                    width: '60px', flexShrink: 0,
                    background: 'var(--surface-panel)',
                    borderRight: '1px solid var(--border-hairline)',
                    display: 'flex', alignItems: 'center', padding: '0 8px',
                  }}>
                    <span style={{
                      fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
                      fontSize: '8px', letterSpacing: '.04em', textTransform: 'uppercase',
                      whiteSpace: 'nowrap', overflow: 'hidden',
                      color: track.muted ? 'var(--text-muted)' : 'var(--text-display)',
                    }}>
                      {track.name}
                    </span>
                  </div>

                  {/* Cell groups */}
                  {GROUPS.map(groupStart => (
                    <div key={groupStart} style={{ display: 'flex', gap: '1px', marginRight: '2px' }}>
                      {OFFSETS.map(offset => {
                        const stepIdx = groupStart + offset
                        const on       = DEMO_ON[track.name]?.has(stepIdx) ?? false
                        const downbeat = stepIdx % 4 === 0
                        return (
                          <div key={stepIdx} style={{
                            position: 'relative', width: '30px', height: '30px',
                            clipPath: CUT_SM, overflow: 'hidden',
                            border: '1px solid',
                            background: on      ? 'var(--accent-primary)'
                                      : downbeat ? 'var(--surface-panel)'
                                                 : 'var(--surface-well)',
                            borderColor: on      ? 'transparent'
                                       : downbeat ? 'var(--border-hairline)'
                                                  : 'var(--border-groove)',
                          }}>
                            <span className="cut-dot" style={{
                              top: '4px', right: '4px', width: '4px', height: '4px',
                              background: on      ? 'var(--accent-active)'
                                        : downbeat ? 'var(--accent-muted)'
                                                   : 'var(--border-hairline)',
                              boxShadow: on ? '0 0 5px rgba(255,160,30,.9)' : undefined,
                            }} />
                            {on && (
                              <div style={{
                                position: 'absolute', left: 0, right: 0, bottom: 0,
                                height: '3px', background: 'rgba(0,0,0,.3)',
                              }}>
                                <div style={{
                                  position: 'absolute', left: 0, bottom: 0,
                                  height: '3px', width: '80%',
                                  background: 'var(--accent-active)',
                                }} />
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* Mini footer strip */}
            <div style={{
              marginTop: '8px', borderTop: '1px solid var(--border-hairline)',
              paddingTop: '7px', display: 'flex', alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: '8px',
                letterSpacing: '.12em', color: 'var(--text-label)',
              }}>
                PATTERN 1
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                {([1, 2, 4] as const).map((n, i) => (
                  <div key={n} style={{
                    position: 'relative', width: '18px', height: '18px',
                    background: i === 0 ? 'var(--accent-primary)' : 'var(--surface-well)',
                    border: i === 0 ? 'none' : '1px solid var(--border-hairline)',
                    clipPath: 'polygon(0 0, calc(100% - 5px) 0, 100% 5px, 100% 100%, 0 100%)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <span style={{
                      fontFamily: 'var(--font-mono)', fontWeight: 500, fontSize: '8px',
                      color: i === 0 ? 'var(--surface-app)' : 'var(--text-label)',
                    }}>
                      {n}
                    </span>
                  </div>
                ))}
              </div>
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: '8px',
                letterSpacing: '.1em', color: 'var(--text-label)',
              }}>
                1/16
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ══ SECTION 2 — The Machine ═════════════════════════════ */}
      <section className="fade-section" style={{
        background: 'var(--surface-panel)',
        borderTop: '1px solid var(--border-hairline)',
        borderBottom: '1px solid var(--border-hairline)',
        padding: '88px 48px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '56px' }}>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '10px',
            letterSpacing: '.28em', color: 'var(--text-muted)',
          }}>01</span>
          <span style={{
            fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
            fontSize: '11px', letterSpacing: '.2em', color: 'var(--text-label)',
            textTransform: 'uppercase',
          }}>The Machine</span>
          <span style={{ flex: 1, height: '1px', background: 'var(--border-hairline)' }} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '64px' }}>

          {/* Timing */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{
              position: 'relative', width: '40px', height: '40px', flexShrink: 0,
              background: 'var(--accent-primary)', clipPath: 'var(--cut)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{ fontSize: '18px', color: 'var(--surface-app)', lineHeight: 1 }}>⏱</span>
              <span className="cut-dot" style={{
                top: '3px', right: '3px', width: '5px', height: '5px',
                background: 'var(--accent-active)',
              }} />
            </div>
            <div style={{
              fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
              fontSize: '14px', letterSpacing: '.04em', color: 'var(--text-display)', lineHeight: 1.2,
            }}>
              Sample-accurate timing
            </div>
            <div style={{
              fontFamily: 'var(--font-ui)', fontSize: '14px',
              color: 'var(--text-label)', lineHeight: 1.7,
            }}>
              Built on the Web Audio API hardware clock — not setTimeout. Your hats
              don't drift. Your kick locks in. Every time.
            </div>
          </div>

          {/* 808s */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{
              position: 'relative', width: '40px', height: '40px', flexShrink: 0,
              background: 'var(--accent-muted)', clipPath: 'var(--cut)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <span style={{
                fontFamily: 'var(--font-mono)', fontWeight: 500, fontSize: '10px',
                letterSpacing: '.04em', lineHeight: 1, color: 'var(--accent-active)',
              }}>808</span>
              <span className="cut-dot" style={{
                top: '3px', right: '3px', width: '5px', height: '5px',
                background: 'var(--accent-active)', boxShadow: '0 0 4px rgba(255,160,30,.8)',
              }} />
            </div>
            <div style={{
              fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
              fontSize: '14px', letterSpacing: '.04em', color: 'var(--text-display)', lineHeight: 1.2,
            }}>
              808s that slide
            </div>
            <div style={{
              fontFamily: 'var(--font-ui)', fontSize: '14px',
              color: 'var(--text-label)', lineHeight: 1.7,
            }}>
              Piano roll with real pitch glide between notes. Sub-bass that moves the
              way it should — smooth, weighted, present.
            </div>
          </div>

          {/* Portability */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{
              position: 'relative', width: '40px', height: '40px', flexShrink: 0,
              background: 'var(--surface-well)', border: '1px solid var(--accent-primary)',
              clipPath: 'var(--cut)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px' }}>
                {[0, 1, 2, 3].map(i => (
                  <span key={i} style={{
                    display: 'block', width: '8px', height: '8px',
                    background: 'var(--accent-active)',
                    clipPath: 'polygon(0 0, calc(100% - 2px) 0, 100% 2px, 100% 100%, 0 100%)',
                  }} />
                ))}
              </div>
              <span className="cut-dot" style={{
                top: '3px', right: '3px', width: '5px', height: '5px',
                background: 'var(--accent-primary)',
              }} />
            </div>
            <div style={{
              fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
              fontSize: '14px', letterSpacing: '.04em', color: 'var(--text-display)', lineHeight: 1.2,
            }}>
              Your beats, your way
            </div>
            <div style={{
              fontFamily: 'var(--font-ui)', fontSize: '14px',
              color: 'var(--text-label)', lineHeight: 1.7,
            }}>
              Export your pattern. Share it as a link. Load it back any time. No
              account. No cloud. No subscription.
            </div>
          </div>
        </div>
      </section>

      {/* ══ SECTION 3 — Kits ════════════════════════════════════ */}
      <section className="fade-section" style={{
        background: 'var(--surface-app)', padding: '88px 48px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: '10px',
            letterSpacing: '.28em', color: 'var(--text-muted)',
          }}>02</span>
          <span style={{
            fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
            fontSize: '11px', letterSpacing: '.2em', color: 'var(--text-label)',
            textTransform: 'uppercase',
          }}>Kits</span>
          <span style={{ flex: 1, height: '1px', background: 'var(--border-hairline)' }} />
        </div>

        <div style={{
          marginBottom: '8px', fontFamily: 'var(--font-display)', fontWeight: 700,
          fontStretch: '125%', fontSize: '36px', color: 'var(--text-display)',
          lineHeight: 1.0, letterSpacing: '-.01em',
        }}>
          Seven kits. All different.
        </div>
        <div style={{
          marginBottom: '56px', fontFamily: 'var(--font-ui)', fontSize: '16px',
          color: 'var(--text-label)', lineHeight: 1.5,
        }}>
          From J Dilla-era boom bap to digital electro to distorted grit.
        </div>

        <div style={{ display: 'flex', gap: '20px' }}>
          {KIT_CARDS.map(kit => (
            <div
              key={kit.name}
              style={{
                position: 'relative', flex: 1, height: '240px',
                background: 'var(--surface-panel)',
                border: '1px solid var(--border-hairline)',
                clipPath: CUT_LG,
                overflow: 'hidden', display: 'flex', flexDirection: 'column',
              }}
            >
              {/* Colour band */}
              <div style={{
                height: '64px', flexShrink: 0,
                background: kit.topBg, position: 'relative',
              }}>
                <span className="cut-dot" style={{
                  top: '6px', right: '6px', width: '5px', height: '5px',
                  background: kit.dotBg,
                  boxShadow: kit.dotGlow,
                }} />
              </div>

              {/* Description */}
              <div style={{
                flex: 1, padding: '14px 14px 0',
                display: 'flex', flexDirection: 'column', gap: '6px', minHeight: 0,
              }}>
                <div style={{
                  fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
                  fontSize: '12px', letterSpacing: '.04em', color: 'var(--text-display)', lineHeight: 1,
                }}>
                  {kit.name}
                </div>
                <div style={{
                  fontFamily: 'var(--font-ui)', fontSize: '11px',
                  color: 'var(--text-label)', lineHeight: 1.5,
                }}>
                  {kit.desc}
                </div>
              </div>

              {/* CTA */}
              <div
                role="button"
                onClick={() => navigate('/studio')}
                style={{ padding: '14px', marginTop: 'auto', cursor: 'pointer' }}
              >
                <span style={{
                  fontFamily: 'var(--font-ui)', fontWeight: 500, fontSize: '11px',
                  letterSpacing: '.06em', color: 'var(--accent-primary)',
                }}>
                  LOAD KIT →
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ══ SECTION 4 — CTA ═════════════════════════════════════ */}
      <section style={{
        background: 'var(--surface-well)',
        borderTop: '1px solid var(--border-hairline)',
        borderBottom: '1px solid var(--border-hairline)',
        padding: '120px 48px',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', textAlign: 'center', gap: '24px',
      }}>
        {/* Live-edge accent line */}
        <div style={{
          width: '2px', height: '40px', background: 'var(--accent-primary)',
          boxShadow: '0 0 10px rgba(242,116,26,.5)', marginBottom: '8px',
        }} />

        <div style={{
          fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
          fontSize: '56px', color: 'var(--text-display)', lineHeight: 1.0, letterSpacing: '-.01em',
        }}>
          Open the studio.
        </div>

        <p style={{
          margin: 0, fontFamily: 'var(--font-ui)', fontSize: '16px',
          color: 'var(--text-label)', lineHeight: 1.65, maxWidth: '480px',
        }}>
          No account. No download. Just open it and make something.
        </p>

        <div
          role="button"
          onClick={() => navigate('/studio')}
          style={{
            marginTop: '8px', position: 'relative',
            width: '240px', height: '56px',
            background: 'var(--accent-primary)', clipPath: CUT_LG,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <span style={{
            fontFamily: 'var(--font-display)', fontWeight: 700, fontStretch: '125%',
            fontSize: '15px', letterSpacing: '.08em', color: 'var(--surface-well)',
            whiteSpace: 'nowrap',
          }}>
            OPEN STUDIO →
          </span>
          <span className="cut-dot" style={{
            top: '4px', right: '4px', width: '5px', height: '5px',
            background: 'var(--accent-active)', boxShadow: '0 0 6px rgba(255,160,30,.95)',
          }} />
        </div>

        {/* Proof tokens */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '32px', marginTop: '8px',
        }}>
          {PROOF_TOKENS.map((label, i) => (
            <Fragment key={label}>
              {i > 0 && (
                <span style={{ width: '1px', height: '12px', background: 'var(--border-hairline)' }} />
              )}
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: '9px',
                letterSpacing: '.2em', color: 'var(--text-muted)',
              }}>
                {label}
              </span>
            </Fragment>
          ))}
        </div>
      </section>

      {/* ══ PAGE FOOTER ═════════════════════════════════════════ */}
      <footer style={{
        height: '48px', background: 'var(--surface-well)',
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', padding: '0 48px',
      }}>
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: '9px',
          letterSpacing: '.18em', color: 'var(--text-muted)',
        }}>
          BEATLAB · RHYTHM COMPOSER · BROWSER-NATIVE
        </span>
        <span style={{
          fontFamily: 'var(--font-mono)', fontSize: '9px',
          letterSpacing: '.18em', color: 'var(--text-muted)',
        }}>
          Built with Web Audio API
        </span>
      </footer>

    </div>
  )
}
