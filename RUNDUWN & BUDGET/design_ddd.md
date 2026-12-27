---
name: Technical Blueprint Production Engine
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
  on-surface-variant: '#bec8d2'
  inverse-surface: '#dae2fd'
  inverse-on-surface: '#283044'
  outline: '#88929b'
  outline-variant: '#3e4850'
  surface-tint: '#89ceff'
  primary: '#89ceff'
  on-primary: '#00344d'
  primary-container: '#0ea5e9'
  on-primary-container: '#003751'
  inverse-primary: '#006591'
  secondary: '#4edea3'
  on-secondary: '#003824'
  secondary-container: '#00a572'
  on-secondary-container: '#00311f'
  tertiary: '#ffb95f'
  on-tertiary: '#472a00'
  tertiary-container: '#d88a00'
  on-tertiary-container: '#4a2c00'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#c9e6ff'
  primary-fixed-dim: '#89ceff'
  on-primary-fixed: '#001e2f'
  on-primary-fixed-variant: '#004c6e'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffddb8'
  tertiary-fixed-dim: '#ffb95f'
  on-tertiary-fixed: '#2a1700'
  on-tertiary-fixed-variant: '#653e00'
  background: '#0b1326'
  on-background: '#dae2fd'
  surface-variant: '#2d3449'
typography:
  headline-lg:
    fontFamily: Space Grotesk
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
  headline-lg-mobile:
    fontFamily: Space Grotesk
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 26px
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  headline-sm:
    fontFamily: Space Grotesk
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  body-lg:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-md:
    fontFamily: Geist
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  body-sm:
    fontFamily: Geist
    fontSize: 11px
    fontWeight: '400'
    lineHeight: 14px
  label-lg:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
  label-md:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
  label-sm:
    fontFamily: JetBrains Mono
    fontSize: 10px
    fontWeight: '400'
    lineHeight: 12px
  code:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '400'
    lineHeight: 14px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 0.5rem
  gutter-sm: 0.25rem
  gutter-lg: 0.75rem
  margin: 0.75rem
  margin-sm: 0.5rem
  margin-lg: 1rem
  space-xs: 0.125rem
  space-sm: 0.25rem
  space-md: 0.5rem
  space-lg: 0.75rem
  space-xl: 1rem
---

## Brand & Style
The design system reflects a precision-engineered, mission-critical workspace tailored for event organizers, technical directors, stage designers, and AV rigging technicians. The aesthetic merges contemporary aerospace instrumentation with architectural CAD software: mathematically rigorous, dark-field optimized for backstage and control-booth visibility, and tuned for extreme operational density.

### Design Movement: Technical Instrumentalist
The design system draws primarily from **Modern High-Density Instrumentation** and **Technical Brutalism**:
- **Information Density:** Prioritize visual economy over decorative whitespace. Every millimeter of screen real estate represents functional control surfaces, coordinates, or telemetry.
- **Mathematical Rigor:** Clear hairline separations (1px borders), orthogonal layouts, calibrated measurement calipers, and active coordinate indicators.
- **High-Contrast Dark Canvas:** Deep slate backdrops absorb ambient light in high-glare or darkened venue environments, directing focus immediately to glowing vectors, stage boundaries, and rigging points.
- **Utilitarian Discipline:** Absence of arbitrary decoration, soft sweeps, or non-functional gradients. Shadows indicate physical modal isolation; outlines define dimensional boundaries.

## Colors
The palette is built upon a multi-tiered slate foundation designed for prolonged eye comfort in darkened lighting consoles, high-contrast clarity under stage floodlights, and instant signal recognition.

### Palette Architecture
- **Base Canvas & Surfaces (Neutral Slate):**
  - Viewport Canvas / Absolute Base: `#0a0f1d` (Deep bedrock canvas for 2D/3D viewport)
  - Base Canvas & Shell: `#0f172a` (Primary frame, dock rails, background)
  - Surface Tier 1 (Panels & Toolbars): `#1e293b` (Docked panels, property inspectors, header toolbars)
  - Surface Tier 2 (Hover states & Cards): `#243247` (Interactive active tool states, sub-palettes)
  - Borders & Hairlines: `#334155` (Crisp structural outlines, viewport coordinate grid primaries)
  - Sub-grid & Calibration Lines: `rgba(51, 65, 85, 0.45)` (Subdivided snapping lines)
- **Primary Technical Blueprint Accent:**
  - Active Vector / Snap Point: `#38bdf8` (High-readability cyan)
  - Selected Object / Primary Action: `#0ea5e9` (Blueprint cyan)
  - Blueprint Watermark / Inactive Guides: `rgba(14, 165, 233, 0.15)`
- **Secondary Clearance Status (Staging Neon):**
  - Safe Rigging / Load Cleared / Live Target: `#10b981` (Vibrant emerald green)
  - Cleared Zone Fill: `rgba(16, 185, 129, 0.12)`
- **Tertiary Safety & Rigging Warnings:**
  - Weight Exceeded / Conflict / Trim Height Alert: `#f59e0b` (Safety amber)
  - Alert Boundary Fill: `rgba(245, 158, 11, 0.14)`
- **Critical Failure / Truss Overload:**
  - Structural Hazard / Collision: `#ef4444` (Hazard crimson)
- **Text & Foreground:**
  - Primary Readouts: `#f8fafc` (Pure high-contrast data)
  - Secondary Labels & Units: `#94a3b8` (Muted parameter descriptors)
  - Disabled / Background Readouts: `#475569`

## Typography
The typographic system uses a three-tier hybrid structure explicitly optimized for dense coordinate data, vector transformation metrics, and legibility at distance.

1. **Display & Structural Titles (`Space Grotesk`):** Applied to panel dock headers, active project mode displays, and major operational modals. The slight technical edge of Space Grotesk reinforces industrial precision without sacrificing structural clarity.
2. **Body & Controls (`Geist`):** Applied to tooltips, operational parameters, property keys, contextual options, and layer trees. Geist provides ultra-neutral legibility, compact horizontal metrics, and consistent rendering across dense lists.
3. **Data Values, Coordinates & Dimensions (`JetBrains Mono`):** Applied unconditionally to millimeter/meter measurement badges, X/Y/Z coordinate inputs, rotational angles, DMX universe/channel addresses, truss weight calculations, and timestamps. Monospacing ensures numerical columns never jitter during live scrubbing or object translation.

## Layout & Spacing
The layout system is founded on a 4px mathematical baseline grid. In professional technical authoring environments, negative space is minimized to guarantee maximum viewport canvas size alongside simultaneous property editing.

### Layout Mechanics
- **Application Shell Architecture:** Fixed-anchor perimeter with flexible central viewport canvas.
  - **Left Rail (Tool Palette):** Fixed 48px or 56px collapsed width; micro-tooling slots.
  - **Top Shelf (Telemetry & Snapping Control):** Fixed 36px height with micro metric indicators.
  - **Right Inspector (BIM & Rigging Parameters):** Fixed 320px dock, collapsible to 0px.
  - **Bottom Panel (DMX/Timeline/Patch Matrix):** Variable height (240px default), multi-tab toggleable.
- **Micro-Spaced Properties Grid:** Multi-column sub-forms inside panels use a 2-column or 3-column micro-grid with `space-sm` (4px) gutters to pack coordinate fields (X, Y, Z, Roll, Pitch, Yaw) closely together.
- **Adaptive Breakpoints:**
  - `Desktop/Workstation (>1440px)`: Full multi-pane persistence (Viewport + Left Toolbox + Double Right Inspector + Bottom Timeline).
  - `Field Laptop (1024px - 1439px)`: Single Right Inspector; bottom drawer switches to overlay.
  - `Tablet / Field Tech Rig (768px - 1023px)`: Side panels convert to slide-over drawers with touch-target expansions (inputs step up to 32px height minimum).

## Elevation & Depth
Depth in this design system is achieved through structural planar layering and crisp single-pixel hairlines rather than diffused, soft-lit organic shadows.

### Elevation Hierarchy
1. **Level 0 (Infinite Canvas / 3D Rigging Floor):** `#0a0f1d` with 1px SVG viewport grid overlay in `#334155` (10m major grid, 1m minor grid, 100mm snap grid).
2. **Level 1 (Docked Control Panels & Tool Shelves):** `#1e293b` surface backed by a solid 1px border of `#334155`. Zero drop shadow; visual separation relies entirely on crisp border lines.
3. **Level 2 (Active Flying Palettes & Popovers):** `#1e293b` surface with an elevated 1px outline in `#475569`, combined with a direct tactical shadow: `0 4px 16px rgba(0, 0, 0, 0.6)`.
4. **Level 3 (System Alert & Load Limit Dialogs):** `#0f172a` container, framed by a high-contrast border in `#0ea5e9` or `#f59e0b`, paired with a deep isolation backdrop `rgba(10, 15, 29, 0.85)` with `backdrop-filter: blur(4px)`.
5. **HUD & Canvas Calipers (Measurement Overlays):** Semi-transparent `#0f172a` (90% opacity) floating pills hovering directly inside the 2D/3D space, bounded by a 1px `#38bdf8` hairline.

## Shapes
The shape philosophy is built on tight, industrial engineering tolerances. Large border radii waste usable functional space and weaken the feel of architectural precision.

### Geometry Specifications
- **Base Level (`roundedness: 1`):** 2px (`0.125rem`) to 4px (`0.25rem`) corner radii for input fields, tool buttons, badges, and coordinate chips.
- **Panels & Dock Containers:** Strict 0px sharp rectangular boundaries along all docking seams. Corner rounding only exists on detached, floating HUD chips (4px).
- **Measurement Badges & Pill Readouts:** 2px subtle radius to maintain compact rectangular grouping while preventing sharp snagging on adjacent canvas geometry.
- **Port / Connection Pins (AV & Patch Nodes):** Perfectly circular (`rounded-full`) pins sized strictly to 8px or 10px diameter with 2px centered cores.

## Components

### 1. Dimension Badges & Caliper Markers
- **Visual Presentation:** Monospaced data tags bound to dynamic dimension lines in the canvas.
- **Structure:** `#0f172a` background with 90% opacity, 1px border in `#38bdf8`.
- **Text:** `JetBrains Mono` 10px, weight 500 in `#f8fafc`. Values append engineering units with lower opacity (`mm`, `m`, `kg`, `kN`).
- **States:** Default (cyan guide), Over-tension / Clearance Conflict (turns `#f59e0b` or `#ef4444` with pulsing 1px border).

### 2. Micro Parameter Inputs (X, Y, Z & Metric Inputs)
- **Visual Presentation:** Ultra-compact numeric inputs with integrated axis prefix labels.
- **Structure:** 24px height. Slate background (`#0f172a`), hairline border (`#334155`). Axis indicator prefix (e.g., `X`, `Y`, `Z`, `W`, `H`) displayed in high-contrast `JetBrains Mono` 10px with dedicated background pill.
- **Interaction:** Drag-to-scrub supported on the prefix badge; double-click opens precise numeric text editing. Focus states trigger a 1px ring in `#0ea5e9` with zero shadow spread.

### 3. Tool Selector Buttons & Palette Strips
- **Visual Presentation:** Square 28x28px or 32x32px flat icons inside the vertical workbench rail.
- **States:**
  - Idle: Transparent surface, icon `#94a3b8`.
  - Hover: `#243247` surface, icon `#f8fafc`.
  - Active / Selected: `#0ea5e9` 15% tinted surface, 1px `#0ea5e9` solid border, icon `#38bdf8`.
  - Tool Dropdown Arrow: 4px triangular marker in bottom-right corner denoting nested flyouts.

### 4. Stage Clearance & Safety Status Chips
- **Visual Presentation:** High-visibility indicators signaling clearance status of flying trusses, speaker clusters, and pyrotechnic safety perimeters.
- **Structure:** Compact capsule with an embedded 6px illuminated status LED.
- **Variants:**
  - *Cleared / Live:* `#10b981` border and dot, background `rgba(16, 185, 129, 0.12)`, text reads `CLEAR: 4.50m`.
  - *Warning / Rigging Trim:* `#f59e0b` border and dot, background `rgba(245, 158, 11, 0.14)`, text reads `TRIM WARN: 0.12m`.
  - *Lockout / Hazard:* `#ef4444` border and flashing dot, background `rgba(239, 68, 68, 0.18)`, text reads `LOAD FAULT: 12.8kN`.

### 5. Hierarchical Object / Layer Tree View
- **Visual Presentation:** High-density indented tree listing truss sections, light fixtures, line arrays, and soft goods.
- **Metrics:** 22px row height, 12px indentation per hierarchy depth.
- **Elements:** Visibility toggle (eye), Lock state (padlock), DMX universe tag, and weight sum summary (`kg`) pinned flush to the right edge in `JetBrains Mono`.

### 6. Technical Cards & Property Groups
- **Visual Presentation:** Flat, zero-radius or 2px-radius slate blocks grouping fixture attributes, photometrics, or structural load calculations.
- **Header:** 24px high header with uppercase 10px `Space Grotesk` title in `#94a3b8`, separated by a 1px `#334155` horizontal rule.
- **Body:** Compact key-value rows arranged in alternating subtle striping (`transparent` vs `rgba(255, 255, 255, 0.02)`).

### 7. Form Controls (Checkboxes, Toggles & Radios)
- **Checkboxes:** 12x12px square with 1px border in `#475569`. Checked state is solid `#0ea5e9` with crisp white SVG check.
- **Switches (Snap / Ortho / Collision):** 24x14px track with a 10x10px square thumb (2px corner radius). Active state tracks in `#0ea5e9` with glowing active pip.