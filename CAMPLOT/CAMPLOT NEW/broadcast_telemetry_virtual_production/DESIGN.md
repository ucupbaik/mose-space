---
name: Broadcast Telemetry & Virtual Production
colors:
  surface: '#0f131c'
  surface-dim: '#0f131c'
  surface-bright: '#353942'
  surface-container-lowest: '#0a0e16'
  surface-container-low: '#181c24'
  surface-container: '#1c2028'
  surface-container-high: '#262a33'
  surface-container-highest: '#31353e'
  on-surface: '#dfe2ee'
  on-surface-variant: '#b9cacb'
  inverse-surface: '#dfe2ee'
  inverse-on-surface: '#2c3039'
  outline: '#849495'
  outline-variant: '#3b494b'
  surface-tint: '#00dbe9'
  primary: '#dbfcff'
  on-primary: '#00363a'
  primary-container: '#00f0ff'
  on-primary-container: '#006970'
  inverse-primary: '#006970'
  secondary: '#d0ffda'
  on-secondary: '#00391c'
  secondary-container: '#07f68e'
  on-secondary-container: '#006c3b'
  tertiary: '#fff4f3'
  on-tertiary: '#680012'
  tertiary-container: '#ffcecc'
  on-tertiary-container: '#c00029'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#7df4ff'
  primary-fixed-dim: '#00dbe9'
  on-primary-fixed: '#002022'
  on-primary-fixed-variant: '#004f54'
  secondary-fixed: '#5bffa0'
  secondary-fixed-dim: '#00e382'
  on-secondary-fixed: '#00210e'
  on-secondary-fixed-variant: '#00522b'
  tertiary-fixed: '#ffdad8'
  tertiary-fixed-dim: '#ffb3b1'
  on-tertiary-fixed: '#410007'
  on-tertiary-fixed-variant: '#92001d'
  background: '#0f131c'
  on-background: '#dfe2ee'
  surface-variant: '#31353e'
typography:
  headline-xl:
    fontFamily: Space Grotesk
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: Space Grotesk
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Space Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: 0em
  headline-sm:
    fontFamily: Space Grotesk
    fontSize: 15px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
    letterSpacing: 0em
  body-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: 0.01em
  body-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: 0.015em
  label-timecode:
    fontFamily: JetBrains Mono
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 22px
    letterSpacing: 0.05em
  label-data-lg:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-data-sm:
    fontFamily: JetBrains Mono
    fontSize: 10px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.04em
  label-tally:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '800'
    lineHeight: 14px
    letterSpacing: 0.08em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 0.5rem
  gutter-mobile: 0.25rem
  margin: 0.75rem
  margin-mobile: 0.5rem
  space-xs: 0.25rem
  space-sm: 0.375rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
---

## Brand & Style

This design system serves technical broadcast directors, virtual production supervisors, and camera operators working under intense live production constraints. The interface emulates high-end studio rack hardware, multi-view monitor walls, and tactical avionics telemetry.

The design movement balances **Industrial Technical Minimalism** with **High-Density Telemetry Brutalism**:
- Deep carbon architecture reduces optical fatigue in pitch-black control rooms and LED volume soundstages.
- Broadcast tally colors carry immediate operational meaning: zero ambiguity between Program (Live Red), Preview (Emerald Green), and Standby/Armed (Amber).
- Precision metrics, frustum telemetry, tracking delays, and lens encoder data take center stage with high-legibility tabular alignment.
- Crisp structural lines and dense dock framing replace decorative soft shadows, maintaining strict workspace economy across multi-display master control consoles.

## Colors

The palette is engineered for high-contrast viewing under dim broadcast studio conditions.

### Core Canvas & Panels
- **Canvas Base**: `#080c14` (Deep void black-slate for the root application shell and canvas stage).
- **Surface Tier 1 (Dock Containers)**: `#0d1424` (Carbon-slate for panel backdrops, side rails, and module racks).
- **Surface Tier 2 (Module Surface)**: `#131d33` (Raised controls, telemetry cards, inspector panels).
- **Surface Tier 3 (Interactive Controls)**: `#1b2947` (Button states, input wells, inactive tab pills).

### Functional Broadcast Accents
- **Primary / Active Telemetry**: `#00f0ff` (Neon Cyan — focal length lines, active frustum outlines, selected camera path, keyframe focus).
- **Preview Tally (PVW)**: `#00f58d` (Broadcast Emerald — next camera in switcher stack, synced genlock, healthy tracking data).
- **Program Tally (PGM / Live)**: `#ff2442` (Critical Red — active live camera feed, recording status, frame-drop alarm).
- **Standby / Caution**: `#ffb800` (Amber Yellow — uncalibrated lens, tracking latency warning, armed triggers).

### Text & Delimiters
- **Text Primary**: `#f0f4fc` (Maximum contrast for timecode, coordinates, and mode indicators).
- **Text Secondary**: `#8a9cb8` (Labels, channel units, inactive camera IDs).
- **Borders & Dividers**: `#1e2d4a` (Crisp technical 1px panel boundaries).
- **Subtle Focus Ring**: `rgba(0, 240, 255, 0.45)` with a 1px solid `#00f0ff` core.

## Typography

The typographic hierarchy separates structural operational context from real-time telemetry:

- **Space Grotesk** commands panel anchors, dock module titles, modal alerts, and camera model identifiers. It projects precision aerospace engineering without sacrificing legibility.
- **Inter** handles non-numerical UI elements, form field labels, metadata annotations, and user workflow guidance.
- **JetBrains Mono** is mandatory for all numerical readouts: SMPTE timecode (HH:MM:SS:FF), XYZ coordinates, Euler rotations (Pitch/Yaw/Roll), Field of View (FOV) angles, focal distances, optical tracking delays, and genlock frame counts. Tabular numbers (`font-variant-numeric: tabular-nums`) must be active at all times to eliminate jitter during continuous data streams.
- All tally badges, lock state chips, and mode tags employ uppercase rendering with tracked-out spacing for instantaneous glanceability.

## Layout & Spacing

Master control suites mandate maximum screen density with zero wasted area.

- **Layout Model**: Modular 24-column dock architecture. Canvas viewports (3D viewport, frustum coverage, multi-cam switcher) hold dominant flexible column spans (16 to 18 columns), flanked by collapsible telemetry inspector panels (6 to 8 columns).
- **Rhythm**: Strict 4px/8px micro-grid. Telemetry readouts utilize ultra-compact vertical density (`space-xs` and `space-sm`) to show extensive coordinate sets without scrolling.
- **Breakpoints**:
  - **Desktop Multi-Screen / Ultra-Wide (≥1920px)**: 4-pane simultaneous layout (3D Stage, PGM Monitor, PVW Monitor, PTZ / Frustum Telemetry Rack).
  - **Standard Studio Console (1280px - 1919px)**: Dual pane with tabbed secondary inspectors and dockable bottom timecode sequencer.
  - **Tablet Field Rig (768px - 1279px)**: Single primary viewport with slide-over telemetry drawers and thumb-optimized tally hotkeys.
  - **Mobile Diagnostic (<768px)**: Stacked single-column card feeds prioritizing live tally status, quick PTZ override nudges, and audio/genlock sync flags.

## Elevation & Depth

This system avoids ambient blurry drop shadows, which reduce contrast and bleed across adjacent video feeds. Instead, depth and separation are created through **structural tonal layering** and **tactile perimeter lines**:

- **Layer 0 (Base Stage)**: `#080c14` background underlying video streams and 3D frustum canvases.
- **Layer 1 (Racks & Docks)**: `#0d1424` surrounded by a 1px crisp outline of `#1e2d4a`.
- **Layer 2 (Module Panels & Readouts)**: `#131d33` with an inner hairline highlight (`1px solid rgba(255, 255, 255, 0.04)`) on the top edge to replicate anodized milled hardware.
- **Layer 3 (Floating Overlays & Heads-Up Display)**: Translucent `#0d1424` at 92% opacity with `backdrop-filter: blur(8px)` and a 1px border colored according to operational state (`#00f0ff` for active tool, `#ff2442` when on-air).
- **Operational Tally Illumination**: Critical states use a localized optical glow:
  - Active PGM Live: `box-shadow: 0 0 12px rgba(255, 36, 66, 0.35), inset 0 0 0 1px #ff2442`.
  - Active PVW Next: `box-shadow: 0 0 12px rgba(0, 245, 141, 0.28), inset 0 0 0 1px #00f58d`.
  - Selected Active Tool / Focus: `box-shadow: 0 0 10px rgba(0, 240, 255, 0.3), inset 0 0 0 1px #00f0ff`.

## Shapes

The design uses a restrained, technical corner radius (`0.25rem` / `4px`) referencing precision-milled broadcast electronics and flight instrumentation.

- **Primary Interactive Targets & Panel Shells**: `rounded` (4px). Keeps edge seams between multi-dock panels ultra-tight without visual gaps.
- **Data Wells & Coordinate Readouts**: `rounded` (4px) with sunken background `#080c14` and 1px `#1e2d4a` border.
- **Tally State Badges & Pill Indicators**: `rounded` (4px) or completely square (0px) when flush with the edge of a video monitor frame.
- **Never Use Large Curves**: Radii larger than 6px are forbidden to avoid consumer-app aesthetics and optimize high-density pixel packaging.

## Components

### Buttons & Trigger Switches
- **Primary / On-Air Switch**: Solid `#ff2442` background with `#080c14` bold text when live, or high-contrast border with neon tally pulsing during countdown.
- **Secondary / Take / Preview**: Solid `#00f58d` or outline with emerald indicator pip.
- **Tool Selection Button**: `#131d33` base, `#1e2d4a` border, `#8a9cb8` text. When active: border shifts to `#00f0ff`, text to `#00f0ff`, with a faint `rgba(0, 240, 255, 0.08)` fill.
- **Cut / Hotkey Buttons**: Compact 28px height, JetBrains Mono labels, immediate zero-duration transition feedback.

### Telemetry Cards & Docks
- **Header**: `#0d1424` background, 32px height, 1px bottom border `#1e2d4a`. Contains category title (Space Grotesk, 11px uppercase) and quick-mute/dock controls.
- **Data Grid**: Multi-column 2-column or 3-column rows displaying parameter name (e.g., `PAN`, `TILT`, `ZOOM`, `FOCAL`, `LATENCY`) in `#8a9cb8` alongside monospace numeric readouts in `#f0f4fc`.

### Tally Indicators & Status Chips
- Rectangular micro-badges with a 6px status LED pip.
- States:
  - `PGM`: Crimson red background tint, solid `#ff2442` text and pip.
  - `PVW`: Emerald green background tint, solid `#00f58d` text and pip.
  - `STBY`: Amber background tint, solid `#ffb800` text and pip.
  - `OFFLINE`: Neutral carbon `#1b2947` border with muted text `#8a9cb8`.

### Monospace Value Inputs (Nudge & Scrub Fields)
- Sunken dark slate wells (`#080c14`).
- Horizontal drag-to-scrub sensitivity with a fine neon-cyan 1px progress track under the number.
- Direct click activates inline monospace editor with instantaneous hardware commit on Enter or blur.

### Sliders & PTZ Crossbars
- **Track**: 2px solid `#1e2d4a` with center-detent notch mark for zero/neutral positions.
- **Thumb**: 12px x 8px rectangular carbon block with a 1px neon border matching active channel state (`#00f0ff`).

### Live Monitor Overlay Frames
- Viewport boundaries render a continuous 2px border matching switcher status: solid red (`#ff2442`) for the on-air Program camera, dashed green (`#00f58d`) for the queued Preview camera, and hairline cyan (`#00f0ff`) when selected for virtual path planning.