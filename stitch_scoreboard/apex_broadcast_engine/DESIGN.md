---
name: Apex Broadcast Engine
colors:
  surface: '#10141a'
  surface-dim: '#10141a'
  surface-bright: '#353940'
  surface-container-lowest: '#0a0e14'
  surface-container-low: '#181c22'
  surface-container: '#1c2026'
  surface-container-high: '#262a31'
  surface-container-highest: '#31353c'
  on-surface: '#dfe2eb'
  on-surface-variant: '#b9cacb'
  inverse-surface: '#dfe2eb'
  inverse-on-surface: '#2d3137'
  outline: '#849495'
  outline-variant: '#3a494b'
  surface-tint: '#00dce6'
  primary: '#e0fdff'
  on-primary: '#00373a'
  primary-container: '#00f2fe'
  on-primary-container: '#006a70'
  inverse-primary: '#00696f'
  secondary: '#f5fff4'
  on-secondary: '#003920'
  secondary-container: '#0affa1'
  on-secondary-container: '#007145'
  tertiary: '#fff5f5'
  on-tertiary: '#670020'
  tertiary-container: '#ffcfd3'
  on-tertiary-container: '#c00043'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#6ff6ff'
  primary-fixed-dim: '#00dce6'
  on-primary-fixed: '#002022'
  on-primary-fixed-variant: '#004f53'
  secondary-fixed: '#54ffaa'
  secondary-fixed-dim: '#00e38e'
  on-secondary-fixed: '#002110'
  on-secondary-fixed-variant: '#005230'
  tertiary-fixed: '#ffd9dc'
  tertiary-fixed-dim: '#ffb2ba'
  on-tertiary-fixed: '#400011'
  on-tertiary-fixed-variant: '#910030'
  background: '#10141a'
  on-background: '#dfe2eb'
  surface-variant: '#31353c'
typography:
  display-jumbotron:
    fontFamily: Space Grotesk
    fontSize: 72px
    fontWeight: '700'
    lineHeight: 76px
    letterSpacing: -0.03em
  display-jumbotron-mobile:
    fontFamily: Space Grotesk
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-xl:
    fontFamily: Space Grotesk
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: Space Grotesk
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 34px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Space Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: '0'
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '500'
    lineHeight: 24px
    letterSpacing: '0'
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: '0'
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: 0.01em
  label-telemetry:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.08em
  label-scoreboard:
    fontFamily: Space Grotesk
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  label-scoreboard-mobile:
    fontFamily: Space Grotesk
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.02em
  label-badge:
    fontFamily: JetBrains Mono
    fontSize: 10px
    fontWeight: '700'
    lineHeight: 12px
    letterSpacing: 0.12em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-desktop: 1.5rem
  margin: 1rem
  margin-desktop: 2.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

The design system embodies the high-octane precision of elite sports telemetry, cutting-edge broadcast overlays, and stadium jumbotrons. Built for real-time operators, arena commentators, and high-frequency spectators, the interface balances instant cognitive legibility under extreme stress with the kinetic energy of modern esports and live stadium feeds.

### Design Movement & Aesthetic
The aesthetic pairs **Futuristic Broadcast Minimalism** with **Tactical Telemetry Glass**. 
- Deep carbon backdrops eliminate light fatigue during long match cycles.
- High-chroma electric neon accents direct focus dynamically to live state changes, clocks, and score increments.
- Precision framing, razor-sharp tabular grids, and subtle metallic borders provide structural discipline, avoiding visual noise while celebrating stats, momentum shifts, and split-second milestones.

## Colors

The palette operates on pure dark-spectrum hierarchy to deliver unmatched contrast ratios against radiant, illuminated indicators.

- **Primary (`#00F2FE` - Cyan Laser):** The pulse of real-time telemetry. Reserved for active tabs, selected states, match timer clocks, possession counters, and forward progress tracking.
- **Secondary (`#05FFA1` - Electric Emerald):** Denotes active live conditions: `ON-AIR`, `LIVE MATCH`, positive momentum, goal confirmation, and successful challenges.
- **Tertiary (`#FF3366` - Flare Crimson):** Critical alerts, penalty box timers, direct red cards, foul limit warnings, and urgent stoppage alerts. Complemented by an amber sub-tone (`#FFB800`) for technical fouls, yellow warnings, and review protocols.
- **Neutral (`#0D1117` - Stadium Carbon):** A layered slate-black scale (`#07090C`, `#0D1117`, `#161B22`, `#21262D`) anchored to prevent pure-black OLED smearing while creating deep, cinematic separation. Text layers scale from `#F0F6FC` (Primary Telemetry) down to `#8B949E` (Metadata / Sub-labels).

## Typography

The type system prioritizes speed of comprehension, mechanical precision, and tabular stability:

- **Display & Headlines (`Space Grotesk`):** Aggressive, architectural, and geometric. It commands immediate attention on jumbotron cards, team abbreviations, set counters, and live period headers.
- **Data & Telemetry (`JetBrains Mono`):** Non-proportional numerals guarantee that timers, clock ticks, possession stats, and foul counts never cause UI jitter or shifting layout shifts during live streaming.
- **Narrative & UI Labels (`Inter`):** Clean, neutral, high-density legibility for rosters, commentary feeds, substitution logs, and administrative controls.
- All numbers representing active game data (scores, game clocks, shot clocks) must enforce tabular figures (`font-variant-numeric: tabular-nums`).

## Layout & Spacing

The architecture operates on a responsive 12-column modular fluid telemetry grid designed to scale from handheld sideline devices to expansive 4K production monitors and LED perimeter boards.

### Grid Rhythm & Adapters
- **Mobile (< 768px):** 4-column flow. Match strips stack vertically; primary score bug remains sticky to top screen viewport (`margin: 1rem`, `gutter: 1rem`). Roster details, foul logs, and play-by-play shift into horizontal sliding drawers.
- **Tablet / Production iPad (768px - 1199px):** 8-column layout. Side-by-side team boards with persistent live timeline and segmented controls.
- **Broadcast Desktop / Control Room (≥ 1200px):** 12-column layout (`margin-desktop: 2.5rem`, `gutter-desktop: 1.5rem`). Split-screen jumbotron module (8 cols) paired with real-time telemetric stream and live control deck (4 cols).
- **Spatial Rhythm:** Built strictly on a 4px geometric sub-grid (`space-xs` = 4px, `space-sm` = 8px, `space-md` = 16px, `space-lg` = 24px, `space-xl` = 40px) to guarantee clean optical alignments across fast-moving data columns.

## Elevation & Depth

Visual hierarchy uses **Tactical Optical Radiance** rather than physical skeuomorphism:

- **Tier 0 (Arena Floor):** `#07090C` background, raw and non-reflective.
- **Tier 1 (Panels & Trays):** Semi-translucent `#0D1117` at 80% opacity with `backdrop-filter: blur(16px)` and ultra-fine 1px border strokes (`#21262D`).
- **Tier 2 (Score Bugs & Floating Overlays):** `#161B22` with a subtle inner rim light (`inset 0 1px 0 0 rgba(255, 255, 255, 0.08)`).
- **Tier 3 (Active Telemetry & Match Glow):** Selective luminous aura around active elements. Instead of muddy drop shadows, active scores and `LIVE` tags emit high-energy, colored diffuse blurs:
  - Cyan Glow: `0 0 20px rgba(0, 242, 254, 0.25)`
  - Emerald Live Aura: `0 0 16px rgba(5, 255, 161, 0.3)`
  - Critical Card Flash: `0 0 24px rgba(255, 51, 102, 0.4)`

## Shapes

The design system deploys **Soft Precision (`roundedness: 1`)**. Roundedness is kept tight (4px default, 8px on master panels, 12px on parent modal containers) to project professional, high-spec hardware durability reminiscent of broadcasting switchers and trackside monitors. 

Pill-shapes are banned for primary panels, reserved solely for micro-indicators such as live status pulses, period pills, and foul chips. Tab items and telemetry cards preserve angled or crisp architectural framing.

## Components

### 1. Broadcast Jumbotron Score Bug
- **Structure:** Dual split card featuring home and away modules flanked by a central neutral clock & period block.
- **Digit Display:** `label-scoreboard` (48px tabular Space Grotesk) inside recessed carbon wells.
- **Score Update Interaction:** Digits update with a vertical kinetic slide and a brief color-matched flash to highlight point surges.
- **Possession & Momentum Indicator:** Subtle 2px neon bar at the base of the active team's score block emitting an electric cyan or team-accented glow.

### 2. Live Status & Telemetry Chips
- **States:** `LIVE`, `HALF-TIME`, `FINAL`, `VAR REVIEW`, `OVERTIME`.
- **Live Chip:** Pill shape (`rounded-full`), `#05FFA1` background at 12% tint with a solid `#05FFA1` text label and a pulsing 6px radial dot running a continuous 1.5s ease-in-out breathing animation.
- **VAR / Stoppage Chip:** `#FF3366` high-contrast badge with `label-badge` styling and border stroke.

### 3. Tactical Tab Navigation
- **Architecture:** Segmented broadcast rail (`Overview`, `Play-by-Play`, `Box Score`, `Team Comparison`, `Shot Chart`).
- **Styling:** Inactive tabs use transparent backgrounds with `#8B949E` text. Active tab switches to high-density `#161B22` background with `#00F2FE` bottom edge border (2px) and crisp `#F0F6FC` typography.

### 4. Interactive Quick-Action Buttons (Control Deck)
- **Primary Action (Score/Event Entry):** Solid `#00F2FE` with dark contrasting text (`#07090C`), bold weights, 4px corner radius. Glow effect triggers on hover and active click states.
- **Secondary Action (Foul / Sub / Undo):** Outlined ghost button with `#21262D` border, elevating to `#F0F6FC` stroke on hover with ambient glass backdrop.
- **Danger Action (Red Card / Penalty):** Solid `#FF3366` with high-contrast white text.

### 5. Data Tables & Foul Trackers
- **Foul Dots:** Visual matrix consisting of segmented LED-style ticks (e.g., 5 foul limit: unlit ticks `#21262D`, filled ticks `#FFB800`, penalty threshold `#FF3366` with blink state).
- **Roster & Player Lists:** Alternating translucent row strips with zero border bleed. Hovering highlights the complete player stat row in `#161B22` while keeping player efficiency ratings permanently pinned.

### 6. Inputs & Toggle Switches
- **Inputs:** Surface `#0D1117` with rigid 1px `#30363D` borders. On focus, border snaps to `#00F2FE` with an instant zero-delay halo ring (`0 0 0 1px #00F2FE`).
- **Toggles:** Compact broadcast switch featuring numeric binary readouts (`1 / 0` or `ON / OFF`) using `JetBrains Mono`.