# BEATLAB — Design System

Locked after Claude Design Prompts 0–4. Do not change any value without
updating tokens.css simultaneously. Every CSS value in the codebase must
reference a variable from this system — no hardcoded hex or px values in
component files.

---

## Surfaces

| Token | Hex | Role |
|-------|-----|------|
| `--surface-app` | `#121110` | App chassis — everything sits on this |
| `--surface-panel` | `#181A18` | Raised module faces — transport, track headers, footer |
| `--surface-well` | `#0A0908` | Machined inset — BPM readout, off-beat cells, popovers |

## Accents

| Token | Hex | Role |
|-------|-----|------|
| `--accent-primary` | `#F2741A` | Voltage amber — brand, focus, ON cells, live edge |
| `--accent-active` | `#FFA01E` | Hotter amber — BPM readout, playhead, blooming dot |
| `--accent-muted` | `#544E47` | Armed but unlit — mute button fill, inactive kit squares |
| `--accent-stop` | `#DA382A` | Power LED red — stop button, danger |

## Text

| Token | Hex | Role |
|-------|-----|------|
| `--text-display` | `#F2EDE4` | Track names, wordmark, kit names |
| `--text-label` | `#88867D` | BPM label, footer text, section headers |
| `--text-value` | `#CEC88E` | Swing readout, secondary numeric values |
| `--text-muted` | `#5A554D` | Muted track names, step numbers, placeholder |

## Borders

| Token | Hex | Role |
|-------|-----|------|
| `--border-hairline` | `#2A2825` | Panel separators, downbeat cell borders |
| `--border-groove` | `#050504` | Off-beat cell borders — nearly invisible |
| `--border-live` | `#F2741A` | Play button, active focus ring |

## Typography

| Role | Family | Weight | Usage |
|------|--------|--------|-------|
| Display | Archivo Expanded | 700 | Wordmark, track names, kit names, section heads |
| Label / Mono | JetBrains Mono | 400 / 500 | BPM readout, step numbers, values, timecode |
| Body / UI | IBM Plex Sans | 400 / 500 | Descriptions, tooltips, button labels |

Google Fonts import string:
```
https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,700&family=JetBrains+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500&display=swap
```

## Spacing — base 4px

| Token | Value | Derivation | Usage |
|-------|-------|------------|-------|
| `--base` | `4px` | 1× | Grid unit |
| `--gap` | `16px` | 4× | Panel & pad gutter |
| `--control-h` | `44px` | 11× | Button / row height |
| `--cell-size` | `56px` | 14× | One step pad — square |
| `--cell-gap` | `2px` | — | Gap between cells in same group |
| `--group-gap` | `4px` | — | Gap between 4-step beat groups |
| `--track-gap` | `4px` | — | Gap between instrument rows |

## Layout measurements

| Token | Value | Role |
|-------|-------|------|
| `--transport-h` | `56px` | Transport bar height |
| `--header-w` | `120px` | Track header sidebar width |
| `--step-strip-h` | `24px` | Step number strip above grid |
| `--footer-h` | `36px` | Footer strip below grid |
| `--kit-panel-w` | `240px` | Kit selection panel width |

## Signature — The Cut

Every pad, panel, button, and interactive element is cut at 45° on the
**top-right corner** using `clip-path: polygon()`.

A 5px dot sits in the cut:
- **Dark** (`#2A2825` or `#544E47`) = inactive / armed
- **Amber** (`#FFA01E`) = active / playing / focused

Implementation:
```css
/* Standard Cut — top-right 45° clip, 10px bevel */
.cut {
  clip-path: polygon(
    0 0,
    calc(100% - 10px) 0,
    100% 10px,
    100% 100%,
    0 100%
  );
  position: relative;
}

/* The dot — positioned in the cut corner */
.cut::after {
  content: '';
  position: absolute;
  top: 3px;
  right: 3px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #2A2825;   /* inactive default */
}

/* Active dot */
.cut.active::after,
.cut[data-active="true"]::after {
  background: #FFA01E;
}
```

**Rule: no `border-radius` anywhere in the codebase.** The Cut is the
only corner treatment. Use `clip-path` exclusively.

## Cell states

| State | Background | Border | Dot |
|-------|-----------|--------|-----|
| OFF / off-beat | `#0A0908` | `1px #050504` | `#2A2825` |
| OFF / downbeat (1,5,9,13) | `#181A18` | `1px #2A2825` | `#544E47` |
| ON / active | `#F2741A` | none | `#FFA01E` |
| ON / playing (flash) | `#FFA01E` → `#FFFFFF` → `#F2741A` | none | `#FFFFFF` |

Downbeat = step index 0, 4, 8, 12 (0-indexed).

## Muted track

When a track is muted:
- All 16 cells: `opacity: 0.4`
- Track name color: `#5A554D` (text-muted)
- M button: `background: #544E47`, dot `#FFA01E`
- Volume fader thumb: greyed, still visible

## Flash animation

```css
@keyframes cell-flash {
  0%   { background: #FFA01E; box-shadow: 0 0 12px #FFA01E; }
  15%  { background: #FFFFFF; box-shadow: 0 0 24px #FFA01E; }
  100% { background: #F2741A; box-shadow: none; }
}
/* Usage: animation: cell-flash 80ms ease-out 1 */

@media (prefers-reduced-motion: reduce) {
  @keyframes cell-flash {
    0%, 100% { background: #F2741A; }
  }
}
```

## Kit indicator squares

Three 8×8px squares next to the kit name in the transport bar.
- Active kit: filled `#F2741A`, The Cut applied
- Inactive kits: filled `#544E47`, The Cut applied

## Velocity bar

Inside every ON cell, at the bottom edge:
- Height: `4px` strip
- Fill width: proportional to velocity (0..1)
- Color: `#FFA01E`
- This is a real DOM element, not a border or pseudo-element

## Playhead

- **Triangle marker**: 8px, filled `#FFA01E`, points down, above step number strip
- **Vertical line**: `2px` wide, `#FFA01E`, full grid height
- Applied via `data-step` attribute on the grid container:

```css
.grid[data-step="4"] .step-cell:nth-child(4n+5) { /* col 5 highlight */ }
```

Actually implemented as a pseudo-element or absolute-positioned overlay
per column — see `grid.css` for the exact implementation.
