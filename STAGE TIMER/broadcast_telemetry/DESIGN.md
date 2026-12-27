---
name: Broadcast Telemetry
colors:
  surface: '#0b1326'
  surface-dim: '#0b1326'
  surface-bright: '#31394d'
  surface-container-lowest: '#060e20'
  surface-container-low: '#131b2e'
  surface-container: '#171f33'
  surface-container-high: '#222a3d'
  surface-container-highest: '#2d3449'
  on-surface: '#dae2fd'
  on-surface-variant: '#bdc9c6'
  inverse-surface: '#dae2fd'
  inverse-on-surface: '#283044'
  outline: '#889391'
  outline-variant: '#3e4947'
  surface-tint: '#80d5cb'
  primary: '#80d5cb'
  on-primary: '#003733'
  primary-container: '#0f766e'
  on-primary-container: '#a3faef'
  inverse-primary: '#006a63'
  secondary: '#7bd0ff'
  on-secondary: '#00354a'
  secondary-container: '#00a6e0'
  on-secondary-container: '#00374d'
  tertiary: '#ffb598'
  on-tertiary: '#552007'
  tertiary-container: '#9c573a'
  on-tertiary-container: '#ffe5db'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#9cf2e8'
  primary-fixed-dim: '#80d5cb'
  on-primary-fixed: '#00201d'
  on-primary-fixed-variant: '#00504a'
  secondary-fixed: '#c4e7ff'
  secondary-fixed-dim: '#7bd0ff'
  on-secondary-fixed: '#001e2c'
  on-secondary-fixed-variant: '#004c69'
  tertiary-fixed: '#ffdbce'
  tertiary-fixed-dim: '#ffb598'
  on-tertiary-fixed: '#370e00'
  on-tertiary-fixed-variant: '#72361b'
  background: '#0b1326'
  on-background: '#dae2fd'
  surface-variant: '#2d3449'
  surface-base: '#0B0F19'
  surface-card: '#1E293B'
  surface-card-hover: '#334155'
  surface-border: '#334155'
  status-running: '#22C55E'
  status-running-bg: '#052E16'
  status-warning: '#F59E0B'
  status-warning-bg: '#451A03'
  status-critical: '#EF4444'
  status-critical-bg: '#450A0A'
  text-primary: '#F8FAFC'
  text-secondary: '#94A3B8'
  text-muted: '#64748B'
typography:
  timer-display-xl:
    fontFamily: JetBrains Mono
    fontSize: 112px
    fontWeight: '700'
    lineHeight: 112px
    letterSpacing: -0.04em
  timer-display-lg:
    fontFamily: JetBrains Mono
    fontSize: 72px
    fontWeight: '700'
    lineHeight: 72px
    letterSpacing: -0.03em
  timer-display-mobile:
    fontFamily: JetBrains Mono
    fontSize: 44px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-xl:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-mono-md:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: 0.02em
  label-mono-sm:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.06em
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
  margin-desktop: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

The design system is engineered for mission-critical live broadcast, stage timing, production control rooms, and hybrid event operations. It communicates uncompromising reliability, hyper-legibility from across a dark room, and low cognitive overhead during live show delivery.

The aesthetic fuses **Minimalist Cockpit UI** with **Precision Instrument Design**:
- High-contrast, deeply saturated dark slate foundations minimize eye strain in dimly lit production booths while preventing screen spill on live stages.
- Pure operational clarity: every control has a defined state, timers are uncompromised focal points, and ambient status cues deliver immediate peripheral awareness without distracting the operator.
- Broadcast cues (active run, cue warning, overtime) leverage industry-standard green, amber, and red signal patterns with high luminous contrast against dark slate containers.

## Colors

The palette establishes a high-contrast dark environment prioritizing high-legibility telemetry and instant optical recognition:

- **Primary (`#0F766E`)**: Deep broadcast teal; serves as the signature brand marker for active navigation states, primary triggers, and confident interactive selections.
- **Secondary (`#38BDF8`)**: Electric sky cyan; highlights secondary actions, active tabs, live connection telemetry, and interactive link elements.
- **Neutral (`#0F172A` / `#0B0F19`)**: Grounding base slate and deep obsidian; preserves true black levels for production monitors and teleprompter attachments.
- **Semantic Status Signals**:
  - **Running / Safe (`#22C55E` / `#052E16`)**: Pure broadcast green for running timers, live stream active states, and nominal audio/video feeds.
  - **Warning / Wrap-Up (`#F59E0B` / `#451A03`)**: Vivid amber indicating final minutes, scheduled segment wrap-up, or audio ducking alerts.
  - **Overtime / Alert (`#EF4444` / `#450A0A`)**: High-luminance red indicating hard stop, time overage, severed feed, or critical hardware disconnection.

## Typography

Typography is calibrated specifically for glanceability and strict spatial alignment:

- **Monospace & Tabular Data (`JetBrains Mono`)**: Mandated for all primary timer readings, countdowns, timestamps, timecodes, port IDs, and numeric readouts. Tabular figures (`tnum`) prevent layout jitter when counters update every millisecond or second.
- **UI Interface & Hierarchy (`Inter`)**: Applied across system labels, modal dialogs, schedule rundowns, and control buttons. Crisp geometric sans forms ensure legibility at micro-scales and extreme viewing angles.
- **Text Hierarchy Rules**:
  - Timer readouts must utilize full uppercase or colon-separated monospaced glyphs with zero kerning flutter.
  - Sub-labels and technical indicators employ uppercase letterspaced monospaced text (`label-mono-sm`) for immediate role distinction.

## Layout & Spacing

The layout is built upon an 8pt modular grid structured for responsive control surfaces, multiviewer screens, and mobile operator remotes:

- **Grid & Alignment**: A fluid 12-column system for wide-screen stage monitors and desktop consoles, collapsing to an adaptive 4-column stack on tablets and mobile handhelds.
- **Visual Rhythms**:
  - Desktop control interfaces preserve dense, accessible toolbars with 16px (`space-md`) component gaps to keep all core playback buttons within immediate thumb/mouse reach.
  - Large stage and confidence monitor modes expand the timer readout area to consume up to 80% of vertical screen height, pushing operational chrome to unobtrusive edge drawers.
- **Responsive Adaptations**:
  - **Mobile (< 768px)**: Stacked rundown queue below the main running counter; sticky control bar fixed to the bottom viewport edge for one-handed operation.
  - **Desktop (≥ 1024px)**: Dual-pane layout featuring an interactive timer canvas on the left/center and live rundown/cue/chat controller drawer docked to the right.

## Elevation & Depth

This system avoids heavy, atmospheric skeuomorphism, relying instead on high-contrast surface containment, subtle optical borders, and ambient status glows:

- **Surface Tiers**:
  - **Floor (Canvas)**: `#0B0F19` — Deepest matte dark background.
  - **Tier 1 (Panels & Cards)**: `#1E293B` — Slate container surface with a 1px border of `#334155`.
  - **Tier 2 (Modals & Overlays)**: `#1E293B` elevated with backdrop blur (`backdrop-filter: blur(12px)`) and a subtle ambient drop shadow (`0 20px 25px -5px rgba(0, 0, 0, 0.6), 0 8px 10px -6px rgba(0, 0, 0, 0.5)`).
- **Status Illumination**:
  - Active elements project localized ambient glows rather than physical elevation. Running states emit a soft 8px halo (`box-shadow: 0 0 16px rgba(34, 197, 94, 0.2)`), warning timers cast an amber halo (`rgba(245, 158, 11, 0.25)`), and overtime timers project a red pulse halo (`rgba(239, 68, 68, 0.35)`).

## Shapes

The design uses a clean, compact **Soft (`roundedness: 1`)** geometry that reinforces a professional hardware-instrument aesthetic:

- Standard controls, inputs, status tags, and button groups use a precise 4px (`0.25rem`) border radius.
- Cards, rundown containers, and modal dialogs adopt an 8px (`0.5rem` / `rounded-lg`) radius to clearly separate interactive panels from the canvas backdrop.
- Timer blocks maintain crisp rectangular contours to ensure numeric displays feel grounded and maximize display area efficiency.

## Components

### Timer Readout Blocks
- Massive, centered tabular numeric displays with real-time status indication.
- The background dynamically shifts to a low-luminance status tint when active (e.g., `#052E16` during standard run, shifting to `#451A03` under warning, and pulsing `#450A0A` during overrun).
- Paired with secondary countdown markers (Target Time, Real-World Clock, Wrap Delta) anchored cleanly below the main numeric counter.

### Status Badges & Indicators
- Compact, high-visibility pills using `label-mono-sm` typography with uppercase tracking.
- Features a glowing status dot indicator (e.g., green dot with ring pulse when live/connected; static slate when disconnected).
- Color-matched to the core signal states: Running (green), Wrap-up (amber), Overtime (red), Blackout/Paused (slate).

### Primary & Control Buttons
- **Play/Pause Toggle**: High-visibility action button. Green fill (`#22C55E`) in standby mode, changing to deep amber (`#F59E0B`) or slate during active pause.
- **Utility Buttons**: Outlined slate buttons (`#1E293B` background, `#334155` border) with high-contrast `#F8FAFC` icon and text labels. State transitions use snappy 150ms ease-out hover fills (`#334155`).
- **Critical Reset/Blackout**: Discrete destructive actions require long-press or outline styling with red hover warnings to prevent accidental triggers during live production.

### Tabbed Popup Modals (Room Settings, Share, Message Broadcast)
- Floating dialog with 1px border (`#334155`) over a dark frosted backdrop overlay (`rgba(11, 15, 25, 0.8)`).
- **Segmented Tab Strip**: Horizontal segmented pill or underline switcher at the top (`General`, `Stage Display`, `Integration / OBS`, `Message Flash`).
- **Broadcast Message Composer**: Live preview pane with bold yellow or white text showing how the on-screen alert will overlay the speaker’s confidence monitor.

### Input Fields & Copy Links
- Background: `#0B0F19` with a crisp `#334155` border, transitioning to `#0F766E` focus ring on interaction.
- Share link fields feature integrated 1-click copy action buttons with immediate tooltip feedback ("Link Copied").

### Rundown List / Cue Sheet Items
- Row-based agenda items with drag handles, drag-reorder capabilities, and individual quick-trigger play buttons.
- The currently active cue is framed in a 1px `#0F766E` border with a subtle teal gradient surface wash.