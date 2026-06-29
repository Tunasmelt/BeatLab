# BEATLAB — Additional Page Prompts

Run these after the core component prompts are complete.
Same session — design system is already in context.

---

## Prompt 6 · Landing Page

```
Design the BEATLAB landing page. This is the public-facing marketing page
that converts visitors into users. The page's single job: get someone to
click "Open Studio" within 10 seconds of arriving.

LOCKED DESIGN SYSTEM (do not deviate):
Surfaces: app #121110 · panel #181A18 · well #0A0908
Accents: primary #F2741A · active #FFA01E · muted #544E47 · stop #DA382A
Text: display #F2EDE4 · label #88867D · value #CEC88E · muted #5A554D
Borders: hairline #2A2825 · groove #050504 · live edge #F2741A
Type: Archivo Expanded 700 · JetBrains Mono 400/500 · IBM Plex Sans 400/500
Signature — The Cut: clip-path: polygon() top-right 45° on all interactive elements.
5px dot: dark = inactive, #FFA01E = active.
No border-radius anywhere.

AUDIENCE: 18–30, hip-hop producers and beatmakers, familiar with
MPC, SP-404, FL Studio. They do not want a web app. They want a tool
that respects the craft.

PAGE STRUCTURE (single scrollable page, starts at 1280px wide):

══════════════════════════════════════
SECTION 1 · HERO (100vh)
══════════════════════════════════════
Navigation bar (48px, full width, surface/panel):
- Left: BEATLAB wordmark (Archivo Expanded, 14px, #F2EDE4)
- Right: three nav links in IBM Plex Sans 12px #88867D — 
  "HOW IT WORKS" · "KITS" · then a CTA button:
  "OPEN STUDIO →" — 120px wide, 36px tall, background #F2741A,
  color #121110, Archivo Expanded 11px, The Cut applied.

Hero content (centered, full height below nav):
- Eyebrow: "BROWSER-NATIVE · NO DOWNLOAD · FREE" 
  JetBrains Mono 10px #88867D, letter-spacing wide
- Headline: "Make beats.
  Right here."
  Archivo Expanded 700, 72px, #F2EDE4, line-height 1.0
  The word "beats" has the amber live-edge underline (#F2741A, 2px)
- Subhead: "A sample-accurate drum machine and 808 sequencer
  that runs in your browser. No plugins. No installs. Just beats."
  IBM Plex Sans 400, 18px, #88867D, max-width 520px, centered
- Primary CTA: "START MAKING BEATS →"
  200px × 52px, background #F2741A, color #121110,
  Archivo Expanded 700, 14px, The Cut applied (large version — 14px bevel)
  Amber dot in cut, active state.
- Secondary CTA: "WATCH DEMO ▶" — ghost button, same size,
  border 1px #2A2825, color #88867D, The Cut

Hero visual (right side, 55% width, or below on smaller screens):
- Show a static preview of the BEATLAB sequencer grid
  (the 4×16 grid from the component work, scaled to fit)
- Behind it: a subtle radial glow in #F2741A at 4% opacity
  centered on the grid — this is the only "glow" effect on the page
- The grid has a live boom-bap pattern visible (same as component work)
- Frame it with a thin 1px #2A2825 border — like a product screenshot
  in a hardware catalog, not a browser chrome mockup

══════════════════════════════════════
SECTION 2 · THE PITCH (auto height)
══════════════════════════════════════
Background: #181A18. Full width.
Top border: 1px #2A2825.

Three columns, equal width, 48px padding each side:

Column 1:
- Icon: a small 32×32px square with The Cut, filled #F2741A
  containing "♩" or a stylized note — use CSS/Unicode, no images
- Heading: "Sample-accurate timing" Archivo Expanded 13px #F2EDE4
- Body: "Built on the Web Audio API hardware clock — not setTimeout.
  Your hats don't drift. Your kick locks in. Every time."
  IBM Plex Sans 400, 13px, #88867D, line-height 1.6

Column 2:
- Icon: square with The Cut, filled #544E47, "808" text inside
  JetBrains Mono 10px #FFA01E
- Heading: "808s that slide" Archivo Expanded 13px #F2EDE4
- Body: "Piano roll with real pitch glide between notes.
  Sub-bass that moves the way it should — smooth, weighted, present."
  IBM Plex Sans 400, 13px, #88867D, line-height 1.6

Column 3:
- Icon: square with The Cut, filled #0A0908, border 1px #F2741A
  containing a small grid of 4 squares (2×2) in amber
- Heading: "Your beats, your way" Archivo Expanded 13px #F2EDE4
- Body: "Export your pattern. Share it as a link. Load it back
  any time. No account. No cloud. No subscription."
  IBM Plex Sans 400, 13px, #88867D, line-height 1.6

══════════════════════════════════════
SECTION 3 · KITS (auto height)
══════════════════════════════════════
Background: #121110. Full width. 80px padding top/bottom.

Section label: "02 KITS" JetBrains Mono 10px #88867D letter-spaced wide
Section heading: "Five kits. All different." Archivo Expanded 700, 36px, #F2EDE4
Body: "From J Dilla-era boom bap to modern trap architecture."
IBM Plex Sans 400, 16px, #88867D

Kit cards — horizontal row, 5 cards:
Each card: 180px wide × 220px tall, background #181A18,
border 1px #2A2825, The Cut applied (larger bevel — 14px).

Per card:
- Top 60px: a colored block — each kit gets a different accent shade:
  BOOM BAP: #F2741A / TRAP: #DA382A / SP-404: #544E47 /
  VINYL CHOP: #88867D / PUNCHY: #FFA01E
  This block has The Cut at top-right.
- Kit name: Archivo Expanded 700, 12px, #F2EDE4, padding 12px
- Descriptor: IBM Plex Sans 400, 11px, #88867D, padding 0 12px
- Bottom: "LOAD KIT →" IBM Plex Sans 500, 10px, #F2741A
  padding 12px, absolute bottom

══════════════════════════════════════
SECTION 4 · CTA FOOTER (auto height)
══════════════════════════════════════
Background: #0A0908. Full width. 120px padding top/bottom.
Bottom border: 1px #2A2825.

Centered content:
- Headline: "Open the studio." Archivo Expanded 700, 56px, #F2EDE4
- Body: "No account. No download. Just open it and make something."
  IBM Plex Sans 400, 16px, #88867D
- CTA: "OPEN STUDIO →" — large version of the button
  240px × 56px, background #F2741A, color #0A0908,
  Archivo Expanded 700, 15px, The Cut (14px bevel), active amber dot

Page footer (48px):
- Left: "BEATLAB · RHYTHM COMPOSER · BROWSER-NATIVE"
  JetBrains Mono 9px #5A554D
- Right: "Built with Web Audio API" JetBrains Mono 9px #5A554D

IMPORTANT DESIGN RULES:
- The hero layout is split: text left 45%, grid preview right 55%
- Only one glow effect exists on the entire page (hero background)
- The Cut must appear on every button, card, and icon block
- No photography, no illustrations — type, geometry, color only
- The amber underline on "beats" in the headline is the signature moment

Deliver: single self-contained HTML file. All CSS in <style> block.
Google Fonts import included. No JavaScript except one scroll-observer
for a subtle fade-in on sections 2 and 3. No border-radius anywhere.
```

---

## Prompt 7 · Workspace Shell

```
Design the BEATLAB Workspace — the authenticated studio shell that
wraps the beat maker. This is what a returning user sees when they
open the app. The beat maker grid lives inside this shell.

LOCKED DESIGN SYSTEM:
Surfaces: app #121110 · panel #181A18 · well #0A0908
Accents: primary #F2741A · active #FFA01E · muted #544E47 · stop #DA382A
Text: display #F2EDE4 · label #88867D · value #CEC88E · muted #5A554D
Borders: hairline #2A2825 · groove #050504 · live edge #F2741A
Type: Archivo Expanded 700 · JetBrains Mono 400/500 · IBM Plex Sans 400/500
Signature — The Cut: clip-path polygon() top-right 45°. 5px dot rule.
No border-radius anywhere.

TARGET VIEWPORT: 1280×800. Nothing scrolls. Everything fits.

WORKSPACE LAYOUT:
┌─────────────────────────────────────────────────────────┐
│  APP BAR  40px  (above the transport)                   │
├─────────────────────────────────────────────────────────┤
│  TRANSPORT BAR  56px  (the existing component)          │
├──────────────┬──────────────────────────────────────────┤
│              │                                          │
│  PATTERN     │  SEQUENCER GRID                          │
│  SIDEBAR     │  (existing 4×16 component)               │
│  180px       │                                          │
│              │                                          │
├──────────────┴──────────────────────────────────────────┤
│  FOOTER STRIP  36px  (existing component)               │
└─────────────────────────────────────────────────────────┘

══════════════════════════════════════
APP BAR (40px, full width)
══════════════════════════════════════
Background: #0A0908 — darker than transport, feels like a system bar.
Bottom border: 1px #2A2825.

Left side:
- BEATLAB wordmark: Archivo Expanded 700, 11px, #F2741A (amber here, not white)
  This is the "you're inside the product" version — more intimate than landing
- Separator: 1px vertical #2A2825, 16px tall
- Project name (editable): "Untitled Beat" IBM Plex Sans 400, 12px, #88867D
  with a subtle underline affordance — clicking this renames the project
- Unsaved dot indicator: 4px circle #FFA01E, appears when there are unsaved changes

Right side (all small, compact):
- "SAVED 2 MIN AGO" JetBrains Mono 9px #5A554D — autosave status
- Icon button: Export — downward arrow icon, 28×28px, The Cut,
  surface/well background. Tooltip: "Export .beat.json"
- Icon button: Share — chain link icon, 28×28px, The Cut. Tooltip: "Copy share link"
- Separator
- "NEW BEAT" button: 80px × 28px, border 1px #2A2825, IBM Plex Sans 500 10px,
  #88867D, The Cut

══════════════════════════════════════
PATTERN SIDEBAR (180px wide, full remaining height)
══════════════════════════════════════
Background: #181A18. Right border: 1px #2A2825.
This panel replaces the track headers (track headers move into the grid area).

Header (32px):
- "PATTERNS" Archivo Expanded 700, 9px, #88867D letter-spaced wide
- Right: "+" button 20×20px The Cut, adds new pattern

Pattern list — each item 44px tall:
Show 4 patterns:

PATTERN 1 (active):
- Left border 2px #F2741A, background #0A0908
- Name: "PATTERN 1" Archivo Expanded 11px #F2EDE4
- Meta: "4 bars · 90 BPM" JetBrains Mono 9px #88867D
- Right: three-dot menu (⋯) 16px #5A554D

PATTERN 2:
- No left border, background transparent (hover: #0A0908)
- Name: "INTRO" Archivo Expanded 11px #88867D
- Meta: "2 bars · 90 BPM" JetBrains Mono 9px #5A554D

PATTERN 3:
- Name: "CHORUS" — same inactive treatment

PATTERN 4:
- Name: "OUTRO" — same inactive treatment

Below the list — "SONG MODE" section (collapsed):
- Header row: "SONG MODE" JetBrains Mono 9px #5A554D + "▸" chevron
- Collapsed — shows "COMING SOON" in #2A2825 barely visible
- 1px top border #2A2825

Bottom of sidebar:
- Kit quick-select strip: 5 small squares 20×20px with The Cut
  Each square shows kit initial: "BB" "TR" "SP" "VC" "PU"
  Active (BB): filled #F2741A. Inactive: #544E47.
  Label above: "KIT" JetBrains Mono 8px #5A554D

══════════════════════════════════════
MAIN AREA (fills remaining space)
══════════════════════════════════════
The existing sequencer grid sits here exactly.
Track headers (120px) remain left of the grid as before.
The grid fills the remaining width.

The step number strip, grid rows, and footer strip are identical
to the component work — do not redesign them, just place them.

Background of the zone below the grid:
#121110 with "SONG MODE · ARRANGE" JetBrains Mono 10px #2A2825
centered — placeholder for Phase 4.

══════════════════════════════════════
VISUAL RULES
══════════════════════════════════════
- The app bar (#0A0908) is slightly darker than transport (#181A18) —
  creates a two-tier hierarchy: system above, studio below
- The pattern sidebar uses the same surface/panel as transport —
  they feel like they belong to the same horizontal band
- The Cut on every interactive element in the sidebar and app bar
- Active pattern left border matches the playhead color exactly (#F2741A)
- The project name "Untitled Beat" should feel like it could be clicked
  (a subtle dotted underline or muted border-bottom)

Deliver: single self-contained HTML file. CSS in <style> block.
Google Fonts imported. No JavaScript. Pure visual.
Show the workspace with PATTERN 1 active, playhead on step 5.
The full layout must fit exactly at 1280×800 with no scrolling.
```

---

## Prompt 8 · Mobile Landing (375px)

```
Design a mobile version of the BEATLAB landing page at 375px viewport.
This is a standalone mobile-optimized page, not a responsive breakpoint.

LOCKED DESIGN SYSTEM (identical to desktop):
Surfaces: app #121110 · panel #181A18 · well #0A0908
Accents: primary #F2741A · active #FFA01E · muted #544E47 · stop #DA382A
Text: display #F2EDE4 · label #88867D · value #CEC88E · muted #5A554D
Type: Archivo Expanded 700 · JetBrains Mono 400/500 · IBM Plex Sans 400/500
Signature — The Cut. No border-radius.

MOBILE LAYOUT (375px wide, scrollable):

SECTION 1 · HERO:
Mobile nav (48px): BEATLAB wordmark left, "OPEN STUDIO" button right
- Button: 120px × 36px, #F2741A background, The Cut, 11px Archivo Expanded

Hero stack (centered, padding 24px):
- Eyebrow: "BROWSER-NATIVE · FREE" JetBrains Mono 9px #88867D
- Headline: "Make beats.
  Right here."
  Archivo Expanded 700, 48px, #F2EDE4 — smaller than desktop but still big
- Subhead: 16px IBM Plex Sans #88867D, max-width 100%
- CTA: "START MAKING BEATS →" full width, 52px tall, #F2741A, The Cut
- Secondary: "WATCH DEMO ▶" full width ghost button

Grid preview (below CTAs):
- Show just the KICK and SNARE rows (2 rows × 8 steps — half the grid)
- Scale cells to fit 375px: cell size ≈ 36px, gap 2px
- Frame with 1px #2A2825 border
- Label below: "16-STEP SEQUENCER" JetBrains Mono 9px #5A554D centered

SECTION 2 · PITCH:
Stack the three columns vertically (not side by side).
Each column: full width, 48px padding, border-bottom 1px #2A2825.

SECTION 3 · KITS:
Horizontal scroll row of kit cards (same cards, 160px each, overflow-x: auto)
Hide scrollbar but keep scroll functionality.

SECTION 4 · CTA:
Headline: 40px (smaller)
CTA button: full width

MOBILE RULES:
- All tap targets minimum 44×44px
- Play button in any shown UI: minimum 48×48px
- Font sizes: headline 48px, section heads 28px, body 15px
- Padding: 24px horizontal throughout
- The Cut on all buttons — clip-path works on mobile

Deliver: single self-contained HTML file. 375px max-width centered.
```

---

## How these pages connect

After all prompts run, extract the HTML files and map them to routes:

```
/                → landing.html    (public, SEO-friendly)
/studio          → workspace.html  (the beat maker shell)
/about           → marketing page  (optional Phase 4)
```

In React Router terms:
```tsx
<Routes>
  <Route path="/"        element={<LandingPage />} />
  <Route path="/studio"  element={<WorkspacePage />} />
</Routes>
```

The WorkspacePage wraps the existing App.tsx content inside the workspace shell.
The LandingPage is a standalone marketing page that links to /studio.

The "OPEN STUDIO →" button on the landing page is the entry point.
First click also triggers the iOS AudioContext resume (useAudioInit fires on mount of WorkspacePage).
