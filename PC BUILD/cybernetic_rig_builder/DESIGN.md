---
name: Cybernetic Rig Builder
colors:
  surface: '#0f131c'
  surface-dim: '#0f131c'
  surface-bright: '#353943'
  surface-container-lowest: '#0a0e17'
  surface-container-low: '#181c25'
  surface-container: '#1c2029'
  surface-container-high: '#262a34'
  surface-container-highest: '#31353f'
  on-surface: '#dfe2ef'
  on-surface-variant: '#e7bcc0'
  inverse-surface: '#dfe2ef'
  inverse-on-surface: '#2c303a'
  outline: '#ad878b'
  outline-variant: '#5d3f42'
  surface-tint: '#ffb2bb'
  primary: '#ffb2bb'
  on-primary: '#670022'
  primary-container: '#ff4f76'
  on-primary-container: '#5a001d'
  inverse-primary: '#bd0045'
  secondary: '#a5e7ff'
  on-secondary: '#003543'
  secondary-container: '#00d2ff'
  on-secondary-container: '#00566a'
  tertiary: '#ffba20'
  on-tertiary: '#412d00'
  tertiary-container: '#bc8700'
  on-tertiary-container: '#392600'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#ffd9dd'
  primary-fixed-dim: '#ffb2bb'
  on-primary-fixed: '#400012'
  on-primary-fixed-variant: '#910033'
  secondary-fixed: '#b6ebff'
  secondary-fixed-dim: '#47d6ff'
  on-secondary-fixed: '#001f28'
  on-secondary-fixed-variant: '#004e60'
  tertiary-fixed: '#ffdea8'
  tertiary-fixed-dim: '#ffba20'
  on-tertiary-fixed: '#271900'
  on-tertiary-fixed-variant: '#5e4200'
  background: '#0f131c'
  on-background: '#dfe2ef'
  surface-variant: '#31353f'
  canvas-base: '#0B0E14'
  surface-raised: '#161B26'
  surface-overlay: '#1E2638'
  border-subtle: '#222A38'
  border-focus: '#38455C'
  text-primary: '#F1F5F9'
  text-secondary: '#94A3B8'
  text-muted: '#64748B'
  status-compatible: '#10B981'
  status-warning: '#F59E0B'
  status-incompatible: '#EF4444'
  benchmark-orange: '#FF5722'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '800'
    lineHeight: 44px
    letterSpacing: -0.03em
  headline-xl-mobile:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '800'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
    letterSpacing: -0.01em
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
  spec-code-lg:
    fontFamily: JetBrains Mono
    fontSize: 18px
    fontWeight: '700'
    lineHeight: 24px
    letterSpacing: -0.02em
  spec-code-md:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: -0.01em
  spec-code-sm:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
  label-caps:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '700'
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
  gutter: 1rem
  gutter-mobile: 0.5rem
  margin: 1.5rem
  margin-mobile: 0.75rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1.25rem
  space-xl: 2rem
---

## Brand & Style

This design system embodies the precision, technical performance, and immersive craft of custom PC architecture and interactive 3D spatial assembly. It serves enthusiast gamers, technical workstation engineers, content creators, and competitive overclockers who demand uncompromising accuracy, tactile clarity, and aesthetic edge.

The design movement blends **High-Contrast Dark Sci-Fi UI** with **Precision Instrument Minimalism**. Deep, layered obsidian panels (`#0B0E14`, `#10141D`, `#161B26`) form an engineered cockpit where subtle tech panel lines frame dense, telemetry-rich hardware information. The interface prioritizes razor-sharp technical legibility, leveraging laser-focused neon accents—hyper-vibrant magenta and electric cyan—to highlight real-time compatibility checks, thermal dissipation warnings, wattage envelopes, and interactive 3D camera controls. The emotional signature is fast, definitive, authoritative, and exhilarating: turning hardware configuration into a frictionless virtual workbench.

## Colors

The palette operates under a mandatory high-contrast dark environment optimized for high-refresh-rate displays and prolonged workshop sessions.

### Surface and Canvas Architecture
- **Base Canvas (`#0B0E14`)**: The foundational void. Used for screen backgrounds, behind 3D canvas viewports, and application body fills.
- **Card & Table Containers (`#10141D`)**: Standard elevated layer for sidebars, hardware inventory lists, and summary bars.
- **Surface Raised (`#161B26`)**: Active hardware row states, popover surfaces, and modular tool trays.
- **Technical Borders (`#222A38`)**: Micro-thin panel dividers separating telemetry data blocks and navigation clusters without visual clutter.

### Accents & Functional Color Coding
- **Primary Electric Magenta (`#FA005E`)**: Reserved for high-value user triggers: "Create Build", "Add Part", "Supporter VIP", and active 3D part rotation indicators.
- **Secondary Neon Cyan (`#00D2FF`)**: Drives interactive compatibility badges, connection pins, and dimensional axes in the 3D viewport.
- **Tertiary Wattage Amber (`#FFB800`)**: Illuminates power supply metrics, thermal overhead notifications, and sales badges.
- **Verification Emerald (`#10B981`)**: Signals guaranteed socket/clearance compatibility (`Compatible 100%`).

## Typography

The typography strategy pairs **Inter** for clean UI navigation and human dialogue with **JetBrains Mono** for hardware specifications, frequencies, prices, socket pinouts, and wattage metrics.

- **System Inter**: Selected for optical clarity across extreme micro-density table lists. Bold weights (`700`, `800`) are used for headlines and build titles, while medium/regular weights handle section labeling and component descriptions.
- **JetBrains Mono**: Deployed exclusively for numbers, currency denominations, wattage measurements (`750W`), dimensions (`336mm GPU clearance`), benchmark scores, and keyboard shortcut indicators (`Ctrl+K`). This creates an immediate cognitive distinction between functional metadata and interface copy.
- **All-Caps Micro Labels (`label-caps`)**: Rendered with generous letter spacing (`0.08em`) to mimic instrumentation readouts on military and aerospace avionics panels.

## Layout & Spacing

This design system uses a technical high-density, multi-pane fluid workspace composed of three primary zones:

1. **Persistent Global Utility Sidebar (240px Desktop, collapsible to 64px icon dock)**: Contains 3D workspace modes, system tools, part catalogs, and community links.
2. **Main Configuration Engine (Fluid 12-Column Grid)**: Carries the build header, real-time KPI metrics row (Price, Compatibility, Wattage, Benchmark), followed by the structured PC Part slots.
3. **Floating 3D Inspector / Canvas Rail**: A side-docked or integrated viewport container that renders the real-time physical build mockup with viewport transformation toggles.

### Breakpoints & Responsive Behavior
- **Desktop (>= 1280px)**: 12-column grid with a fixed left navigation, 16px (`1rem`) gutters, and compact 36px table row heights for maximum information per vertical scroll.
- **Tablet (768px - 1279px)**: Sidebar shrinks to a collapsed icon bar; the KPI metric bar shifts to a 2x2 modular matrix.
- **Mobile (< 768px)**: Single-column flow with horizontal swipeable metric pill carousels, bottom sheet modals for hardware slot population, and a toggleable bottom-docked 3D preview sheet.

## Elevation & Depth

Visual depth is achieved through **Tonal Stacking and High-Tech Luminescent Accents**, rather than heavy blurry drop shadows that muddy dark themes.

- **Base Layer (0dp)**: Deep slate black background (`#0B0E14`).
- **Panel Surface (1dp)**: Component cards and table rows sit at `#10141D` framed by a 1px razor line border of `#222A38`.
- **Raised Interactive Layer (2dp)**: Hovered hardware slots, toolbars, and active chips elevate to `#161B26` with a subtle top edge specular highlight (`rgba(255, 255, 255, 0.05)`).
- **Luminescent Accent Highlights**: Active badges and focus rings cast tightly concentrated neon glows:
  - Magenta CTA glow: `0 0 16px rgba(250, 0, 94, 0.35)`
  - Cyan Compatibility glow: `0 0 12px rgba(0, 210, 255, 0.30)`
  - Wattage / Caution glow: `0 0 12px rgba(255, 184, 0, 0.25)`
- **Modals & Flyouts (3dp)**: Translucent dark overlays using `rgba(11, 14, 20, 0.82)` with `backdrop-filter: blur(12px)` and a crisp `#222A38` boundary line.

## Shapes

The design system adopts a **Soft Industrial Geometry (Level 1)**. Elements feature precise, slightly softened corners (4px base radius, 8px for cards and major containers) that invoke precision-milled aluminum chassis, discrete GPUs, and internal motherboard heatsinks.

- **Micro Badges & Chips**: 4px border radius for compact alignment within spec grids.
- **Buttons & Search Inputs**: 6px border radius, maintaining a sharp, tactical footprint.
- **Hardware Cards & Modal Shells**: 8px border radius (`rounded-lg`), presenting clean boundaries without feeling overly bulbous or whimsical.
- **Circular Elements**: Strictly limited to status pulse dots, user avatars, and 3D viewport orientation gizmos.

## Components

### Buttons & Action Controls
- **Primary Action (Build / Purchase / Supporter)**: Solid `#FA005E` background, pure white text (`Inter 600`), 0 0 16px glow on hover, micro-beveled feel with 6px radius.
- **Secondary Action (Clone Build / Share)**: `#161B26` container, 1px `#222A38` border, subtle cyan hover state (`border-color: #00D2FF`).
- **3D Viewport Controls**: Small square (36x36px) dark frosted buttons (`#161B26/80`) with vector line icons (wireframe toggle, explode view, rotate, screenshot) that illuminate with a cyan outline when toggled.

### Telemetry KPI Badges (Price, Compatibility, Wattage, Benchmark)
- Rectangular modular chips housed in `#10141D` with 1px `#222A38` border.
- Left-flanked by a colored status emblem:
  - **Price Pill**: Emerald green icon with JetBrains Mono bold text.
  - **Compatibility Badge**: Cyan `#00D2FF` shield with checkmark; transforms to amber `#FFB800` warning icon on dimensional or BIOS conflicts.
  - **Wattage Gauge**: Amber `#FFB800` bolt with monospace dynamic load calculations (`485W / 750W`).

### Hardware Table Rows
- Dense 44px rows alternating with hairline dividers.
- Left zone: Category pill (`CPU`, `GPU`, `Motherboard`, `RAM`) in muted uppercase monospace.
- Center zone: Part thumbnail, product brand/model title, and micro-tags (e.g., `LGA1700`, `PCIe 5.0`, `DDR5-6000`).
- Right zone: Price in JetBrains Mono, retailer status, and a quick-swap / removal icon button that reveals on row hover.

### Form Inputs & Search Fields
- Global Part Finder bar (`Ctrl+K` hint on right) features an inset dark surface (`#0B0E14`), `#222A38` perimeter, and transitions to a clean `#00D2FF` outline upon active keystroke with zero layout shift.

### Checkboxes & Segmented Toggles
- Custom square checkboxes (16x16px) with 3px inner radius. Unchecked: `#161B26` background with `#222A38` outline. Checked: `#FA005E` fill with an optical white angled check.
- Tab bars (e.g., `Parts` vs `Price History`) use underline indicators lit with primary magenta.