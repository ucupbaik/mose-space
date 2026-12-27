---
name: Cinema Plot Precision
colors:
  surface: '#131315'
  surface-dim: '#131315'
  surface-bright: '#39393b'
  surface-container-lowest: '#0e0e10'
  surface-container-low: '#1c1b1e'
  surface-container: '#201f22'
  surface-container-high: '#2a2a2c'
  surface-container-highest: '#353437'
  on-surface: '#e5e1e4'
  on-surface-variant: '#d4c4b0'
  inverse-surface: '#e5e1e4'
  inverse-on-surface: '#313032'
  outline: '#9c8f7c'
  outline-variant: '#504536'
  surface-tint: '#f9bc54'
  primary: '#ffd698'
  on-primary: '#432c00'
  primary-container: '#f2b64f'
  on-primary-container: '#6a4800'
  inverse-primary: '#7f5700'
  secondary: '#4edea3'
  on-secondary: '#003824'
  secondary-container: '#00a572'
  on-secondary-container: '#00311f'
  tertiary: '#96e9ff'
  on-tertiary: '#003640'
  tertiary-container: '#43d1f0'
  on-tertiary-container: '#005766'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#ffdead'
  primary-fixed-dim: '#f9bc54'
  on-primary-fixed: '#281900'
  on-primary-fixed-variant: '#604100'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#acedff'
  tertiary-fixed-dim: '#4cd7f6'
  on-tertiary-fixed: '#001f26'
  on-tertiary-fixed-variant: '#004e5c'
  background: '#131315'
  on-background: '#e5e1e4'
  surface-variant: '#353437'
  tally-rec: '#EF4444'
  surface-base: '#08080A'
  surface-panel: '#101014'
  surface-element: '#18181B'
  border-subtle: '#27272A'
  border-active: '#3F3F46'
  amber-glow: '#F59E0B'
  amber-dim: '#D97706'
  telemetry-text: '#A5A29B'
  optic-white: '#F1EEE6'
typography:
  headline-xl:
    fontFamily: Space Grotesk
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: Space Grotesk
    fontSize: 30px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Space Grotesk
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Space Grotesk
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 30px
    letterSpacing: 0em
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: 0em
  body-lg:
    fontFamily: Geist
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Geist
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  label-telemetry-lg:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
    letterSpacing: 0.05em
  label-telemetry-sm:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.08em
  timecode:
    fontFamily: JetBrains Mono
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 22px
    letterSpacing: 0.1em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 0.75rem
  gutter-mobile: 0.5rem
  margin: 1rem
  margin-mobile: 0.75rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1.25rem
  space-xl: 2rem
---

## Brand & Style

This design system is engineered for professional cinematographers, directors of photography, multicam vision mixers, and digital imaging technicians (DITs). The target audience operates in dimly lit studio control rooms, sound stages, and broadcast trailers where screen glare must be minimized and mission-critical telemetry must be parsed instantly.

The visual direction combines **high-contrast technical brutalism** with **broadcast console minimalism**. It draws inspiration from hardware camera monitors, precision lens barrel engravings, waveform monitors, and military-grade field recorders. Visual weight is concentrated on thin, structural dark borders, obsidian tiered surfaces, warm optical amber highlights resembling tungsten bulbs and status tally lights, and crisp telemetry readouts. The interface evokes clinical exactness, professional authority, and tactile mechanical confidence.

## Colors

The palette is engineered specifically for deep-dark, eye-fatigue-free cinema operation:

- **Pitch Black Canvas (`#08080A`)**: The absolute background foundation, absorbing ambient spill light on dark film sets.
- **Panel Containers (`#101014`, `#18181B`)**: Architectural tiers that define console bays, gear racks, and overhead timeline strips without breaking the low-luminance envelope.
- **Golden Optical Amber (`#F2B64F`, `#F59E0B`, `#D97706`)**: The primary chromatic anchor representing active camera heads, focused optical angles, field-of-view cones, and primary action triggers.
- **Precision Emerald & Cyan (`#10B981`, `#06B6D4`)**: Secondary and tertiary telemetry colors reserved for secondary camera tracks, audio sync locks, active wireless feeds, and vector plot coordinates.
- **Tally Red (`#EF4444`)**: A dedicated functional alert accent strictly reserved for active broadcast feed recording (REC) status.
- **Typography Neutrals (`#F1EEE6`, `#A5A29B`)**: High-legibility, warm-tinted off-whites and muted metallic grays ensuring crisp contrast without optical vibration.

## Typography

The typography architecture is organized into three distinct tiers:

1. **Display & Structural Navigation (`Space Grotesk`)**: Technical, structured geometric sans with authoritative presence. Used for rack titles, plot mode switches, camera indices, and modal headers.
2. **Body & Controls (`Geist`)**: Neutral, highly disciplined grotesque engineered for screen legibility. Ensures seamless reading of notes, crew rosters, lens metadata, and shot descriptions.
3. **Data Telemetry, Metrics & Timecodes (`JetBrains Mono`)**: Strict tabular monospace numbers and compact metadata readouts. Used for SMPTE timecodes (`01:24:16:08`), focal lengths (`35mm T1.5`), sensor resolutions, Pan/Tilt/Roll axes, and DMX address readouts. All telemetry metrics must be uppercase with expanded letter spacing for immediate legibility in high-stress operational environments.

## Layout & Spacing

This design system uses a high-density, multi-pane workbench layout optimized for widescreen workstation displays and field tablets.

- **Grid Architecture**: A modular 12-column or 24-subcolumn docked console model. Workspaces split between persistent inspector sidebars (width: 320px fixed), a central infinite 2D canvas (overhead stage/studio plot), and a bottom docked multicam switcher/cue timeline.
- **Rhythm & Density**: Built on an uncompromising 4px baseline. Tight gutters (`0.75rem`) maximize screen real estate for gear cards, lens parameter inputs, and vector canvas coordinate grids.
- **Form Factor Adaptations**:
  - **Desktop (>= 1280px)**: Multi-bay split view with persistent plot vector canvas, active telemetry drawer, and multicam live strip.
  - **Tablet (768px - 1279px)**: Collapsible gear inspectors with floating radial dial selectors and touch-optimized scrub zones.
  - **Mobile (< 768px)**: Segmented switcher mode alternating between full-screen Stage Plot and Gear Roster with persistent bottom timecode telemetry.

## Elevation & Depth

Visual hierarchy does not rely on diffused drop shadows, which dilute the pitch-black stage environment. Depth is achieved via **tonal layering**, **fine architectural borders**, and **luminescent focal glows**:

- **Layer 0 (Canvas Base)**: Pitch black (`#08080A`) serving as the studio floor or vector overhead coordinate grid.
- **Layer 1 (Panels & Trays)**: Deep charcoal-tinted obsidian (`#101014`) bounded by a razor-thin 1px line (`#27272A`).
- **Layer 2 (Gear Cards & Input Bays)**: Raised substrate (`#18181B`) with 1px structural borders (`#3F3F46`).
- **Layer 3 (Active Focus & Overlays)**: Border illumination via amber aura (`box-shadow: 0 0 12px -2px rgba(245, 158, 11, 0.35)`). Active live camera rigs and primary tally triggers project a calibrated optical glow rather than a cast shadow.
- **Backdrop Filters**: Modals, radial HUD lens dials, and floating telemetry readouts utilize a 12px backdrop blur with 85% surface opacity to maintain spatial reference to the underlying camera plot.

## Shapes

The interface embraces a calibrated, precision-machined aesthetic:

- **Soft Geometry (`roundedness: 1`)**: Base elements feature compact 0.25rem (4px) radii, echoing milled aluminum equipment chassis and broadcast monitor bezels.
- **Card Containers & Modules**: Outer shells utilize 0.5rem (`rounded-lg`), maintaining tight geometric discipline without soft playfulness.
- **Circular Indicators**: Status tally beacons, focal center pips, camera rig indices, and rotation origin markers remain strictly 100% circular (`rounded-full`).
- **Notches & Chamfers**: Overhead plot items (cameras, dollies, flags, lights) incorporate directional vector arrows and chamfered viewing cones to communicate orientation at a glance.

## Components

### Buttons & Trigger Controls
- **Primary Operational Button**: Golden amber background (`#F2B64F`) with deep charcoal typography (`#08080A`), bold weight, 4px border radius. Hover introduces an amber perimeter glow (`#F59E0B`).
- **Secondary / Ghost Button**: Pitch surface (`#101014`) with 1px border (`#27272A`), off-white typography (`#F1EEE6`). Hover states elevate the border to `#3F3F46` with slight surface lightening.
- **Tally Action Button**: High-alert REC trigger in crimson red (`#EF4444`) with pulsing status pip.

### Camera Gear Cards
- Modular equipment cards framed with 1px `#27272A` borders on `#101014` background.
- Top bar displays camera callsign (e.g., `CAM A`, `CRANE 01`) in monospace bold alongside a color-coded circular status badge (Amber = Primary, Cyan = Aux/B-Cam, Emerald = Locked).
- Middle payload houses lens specs (Focal length, Aperture, Sensor format) styled in high-density tabular metadata.
- Bottom actions provide quick toggles for View Cone angle, Field of View (FOV) visualization, and wireless feed pairing.

### Input Fields & Parameter Steppers
- Input containers feature `#18181B` fill with `#27272A` resting border. Focus transitions the border to `#F2B64F` with a soft 1px glow.
- Numeric inputs for coordinates (X/Y/Z), pan degrees, and focal lengths include micro-stepper arrows and integrated monospace unit suffixes (`mm`, `°`, `fps`).

### Chips & Telemetry Tags
- Compact tags with 2px corner radius, upper-case monospace typography (`11px`), and subdued backgrounds (`rgba(255, 255, 255, 0.04)`).
- Filter status chips indicate channel lock, LUT profiles (`LOG-C`, `S-Log3`), and resolution readouts (`4K UHD`, `8K DCI`).

### Overhead Plot Diagrams & Vector Elements
- Grid overlay composed of 1px dotted lines at 1-meter intervals (`#18181B`) on pitch black.
- Camera rigs rendered as circular nodes with directional vector cones rendered as semi-transparent fills (`rgba(242, 182, 79, 0.15)`) bounded by crisp 1px strokes.
- Active selected nodes trigger outer concentric rings with crosshair alignment guides.

### Checkboxes, Radios & Switches
- Mechanical micro-switches: Toggle tracks utilize `#18181B` with `#27272A` borders; thumb toggles snap with crisp transitions and light up in amber or emerald when active.
- Checkboxes use 2px rounded squares with solid amber fill and pitch-black checkmark iconography upon selection.