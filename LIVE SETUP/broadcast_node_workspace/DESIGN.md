---
name: Broadcast Node Workspace
colors:
  surface: '#0f131d'
  surface-dim: '#0f131d'
  surface-bright: '#353944'
  surface-container-lowest: '#0a0e18'
  surface-container-low: '#171b26'
  surface-container: '#1c1f2a'
  surface-container-high: '#262a35'
  surface-container-highest: '#313540'
  on-surface: '#dfe2f1'
  on-surface-variant: '#c2c6d6'
  inverse-surface: '#dfe2f1'
  inverse-on-surface: '#2c303b'
  outline: '#8c909f'
  outline-variant: '#424754'
  surface-tint: '#adc6ff'
  primary: '#adc6ff'
  on-primary: '#002e6a'
  primary-container: '#4d8eff'
  on-primary-container: '#00285d'
  inverse-primary: '#005ac2'
  secondary: '#4edea3'
  on-secondary: '#003824'
  secondary-container: '#00a572'
  on-secondary-container: '#00311f'
  tertiary: '#ffb95f'
  on-tertiary: '#472a00'
  tertiary-container: '#ca8100'
  on-tertiary-container: '#3e2400'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#d8e2ff'
  primary-fixed-dim: '#adc6ff'
  on-primary-fixed: '#001a42'
  on-primary-fixed-variant: '#004395'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffddb8'
  tertiary-fixed-dim: '#ffb95f'
  on-tertiary-fixed: '#2a1700'
  on-tertiary-fixed-variant: '#653e00'
  background: '#0f131d'
  on-background: '#dfe2f1'
  surface-variant: '#313540'
  signal-hdmi: '#3B82F6'
  signal-sdi: '#F59E0B'
  signal-audio-xlr: '#A855F7'
  signal-ndi-eth: '#10B981'
  signal-usb-c: '#06B6D4'
  signal-power-ac: '#EF4444'
  surface-base: '#0B0F19'
  surface-rack: '#111827'
  surface-card: '#161F30'
  surface-border: '#1F2937'
  tally-program: '#EF4444'
  tally-preview: '#10B981'
typography:
  headline-lg:
    fontFamily: Hanken Grotesk
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Hanken Grotesk
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Hanken Grotesk
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
  body-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  body-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-md:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.04em
  label-sm:
    fontFamily: JetBrains Mono
    fontSize: 9px
    fontWeight: '600'
    lineHeight: 12px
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
  gutter-canvas: 1.5rem
  margin: 1rem
  margin-panel: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
---

## Brand & Style
The design system delivers a high-density, mission-critical interface tailored for technical broadcast engineers, AV integrators, and live production operators. Combining the tactical precision of rack-mounted studio hardware (such as Blackmagic ATEM, Dante Controller) with the fluid graph ergonomics of node-based visual programming environments (Unreal Blueprints, TouchDesigner, Cables.gl), it prioritizes situational awareness, low-latency legibility, and zero visual ambiguity under high-stress live scenarios.

The aesthetic philosophy centers on **Technical Brutalism meets High-Density Studio Glass**. Deep pitch-black surfaces minimize eye fatigue in dark control rooms, while hyper-saturated signal-coded accents punctuate key connection paths, active routing nodes, and telemetry metrics. High-contrast line work, subtle structural grids, and monospaced diagnostic overlays ensure that critical signal anomalies, frame drops, and sync slips are immediately distinguishable at a distance.

## Colors
The palette is engineered around dark-mode discipline and functional signal encoding. The background foundation (`#0B0F19`) reduces visual glare and recedes behind the routing topology, while secondary surfaces (`#111827` and `#161F30`) delineate physical chassis boundaries and node containers.

Each physical protocol adheres strictly to an industry-standardized chromatic code:
- **HDMI / DVI (`signal-hdmi`, #3B82F6):** Primary visual video piping and consumer feeds.
- **SDI 3G/6G/12G (`signal-sdi`, #F59E0B):** Baseband professional uncompressed serial lines.
- **Dante / AES67 / XLR (`signal-audio-xlr`, #A855F7):** Multichannel audio flows, word clocks, and analog balanced patches.
- **NDI / IP / Ethernet (`signal-ndi-eth`, #10B981):** High-bandwidth network video streams and PTP sync.
- **USB / Thunderbolt (`signal-usb-c`, #06B6D4):** Capture card inputs, PTZ control telemetry, and peripheral data.
- **Power / Sync / Fault (`signal-power-ac`, #EF4444):** Redundant mains lines, genlock failure alerts, and on-air program tally.

Active connections use neon glow luminescence along Bezier paths, transitioning to semi-muted slate (`#374151`) when disconnected or unassigned.

## Typography
Typography is divided across structural roles to optimize reading speed across varying visual distances:
- **Headlines (Hanken Grotesk):** Provides strong, contemporary geometric anchors for hardware chassis names, master bus identifiers, and panel headers.
- **Body UI (Inter):** Maximizes neutral legibility within configuration sidecars, contextual parameter panels, and tooltips.
- **Technical & Signal Metadata (JetBrains Mono):** Monospaced precision applied to frame rates (e.g., `59.94 fps`), color spaces (`Rec.709 4:2:2 10-bit`), resolution matrices (`3840x2160`), IP/Port endpoints, audio sample rates (`48kHz / 24-bit`), and packet latency counters. Ensures tabular numeric tracking without jitter during dynamic status updates.

## Layout & Spacing
The layout follows a multi-tier workspace architecture:
1. **Infinite Node Canvas:** A central 2D viewport utilizing an infinite background grid spaced at 16px and 64px major intervals.
2. **Docked Tool Trays & Sidebars:** Fixed left rail (device library / sources) and right rail (diagnostics / patch matrices), spanning 280px to 360px on desktop.
3. **Bottom Diagnostic Shelf:** Collapsible 160px high telemetry panel displaying live audio decibel VU meters, frame-drop timelines, and sync indicators.

Responsive scaling adapts by docking floating panels into sliding sheets on tablets and converting the graph view to a structured list matrix on mobile form factors. Compact micro-spacing (`space-xs` and `space-sm`) is standard inside hardware modules to support the high density demanded by enterprise control software.

## Elevation & Depth
Depth is produced via subtle tonal stepping and sharp hairline borders rather than diffuse drop shadows, preserving crisp vector lines even on high-DPI field monitors:
- **Canvas Base (`#0B0F19`):** Lowest elevation. Flat, unlit plane overlaid with dot or line coordinate grid patterns at 10% opacity.
- **Hardware Chassis Nodes (`#111827`):** Elevated above the canvas with a 1px solid border (`#1F2937`) and an inner top-edge 1px highlight (`rgba(255, 255, 255, 0.05)`).
- **Active Node Selection:** Outer border switches to active protocol color (`#3B82F6` or `#10B981`) paired with a 2px concentrated glow (`0 0 12px rgba(59, 130, 246, 0.35)`).
- **Floating Overlays & Inspect Modals (`#161F30`):** Floating inspector panels and context palettes float above nodes with a distinct edge line (`#374151`) and dark occlusion shadow (`0 8px 24px rgba(0, 0, 0, 0.65)`).

## Shapes
The system relies on compact, tactical rounding (`roundedness: 1`). Node boxes, input port connectors, patch buttons, and modal dialogs use tight 4px (`0.25rem`) corners to mimic rack-mounted metal faceplates and precision-machined audio-video hardware. Circular forms are reserved exclusively for circular signal port sockets (BNC, XLR, DIN pins) and live LED status beacons.

## Components

### Hardware Device Nodes (Canvas Blocks)
- **Container:** Dark chassis card (`#111827`) with a 4px corner radius, top device header bar indicating unit name and device IP.
- **Port Rails:** Left rail for inputs, right rail for outputs. Each port pin displays a 10px circular socket tagged with its protocol color (e.g., Gold for SDI, Purple for XLR), an inline label in `label-sm`, and live signal lock state.
- **Mini Telemetry Badge:** Embedded 1-line display showing current signal format (e.g., `1080p59.94 / 4:2:2`) in `JetBrains Mono`.

### Cable Connectors & Splines
- Smooth cubic Bezier curves running between output and input pins.
- **Thickness:** 2px idle, 3px active/dragged.
- **State Colors:** Muted slate when inactive; illuminated protocol neon when carrying validated sync; flashing red when frame sync or carrier is broken.

### Status Indicators & Tally Beacons
- **Tally Indicator:** 8px circular pill or border glow toggling between green (Preview) and high-visibility red (Program/On-Air).
- **Lock Beacon:** Micro LED pulsing green on active sync lock, static amber during clock acquisition, and blinking red on signal loss.

### Audio VU Level Meters
- Vertical and horizontal segmented bar displays composed of 1px segmented LED blocks.
- **Threshold Gradients:** Green (-48 dBFS to -18 dBFS), Amber (-18 dBFS to -3 dBFS), and Peak Clip Red (-3 dBFS to 0 dBFS) with a 2-second hold indicator for digital peak transients.

### Buttons & Quick Switches
- Solid low-profile controls with 1px border.
- Primary actions use bright blue/emerald fills with dark text. Utility buttons use translucent dark backgrounds (`rgba(31, 41, 55, 0.6)`) with high-contrast text and crisp hover highlights.

### Matrix Cross-point Cells
- Dense interactive routing grid where intersections highlight signal routes with glowing status dots. Clicking routes or un-routes patches with instantaneous binary feedback.