---
name: Obsidian & Gilded Editorial
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#3a3939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1c1b1b'
  surface-container: '#201f1f'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353534'
  on-surface: '#e5e2e1'
  on-surface-variant: '#d0c5b3'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#313030'
  outline: '#99907f'
  outline-variant: '#4d4638'
  surface-tint: '#e7c26c'
  primary: '#f4cd76'
  on-primary: '#3f2e00'
  primary-container: '#d6b25e'
  on-primary-container: '#5b4400'
  inverse-primary: '#765a0b'
  secondary: '#e3c373'
  on-secondary: '#3e2e00'
  secondary-container: '#5e4800'
  on-secondary-container: '#d7b969'
  tertiary: '#81e6b0'
  on-tertiary: '#003822'
  tertiary-container: '#65ca95'
  on-tertiary-container: '#005334'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#ffdf9a'
  primary-fixed-dim: '#e7c26c'
  on-primary-fixed: '#251a00'
  on-primary-fixed-variant: '#5a4300'
  secondary-fixed: '#ffdf92'
  secondary-fixed-dim: '#e3c373'
  on-secondary-fixed: '#241a00'
  on-secondary-fixed-variant: '#594400'
  tertiary-fixed: '#91f7bf'
  tertiary-fixed-dim: '#75daa4'
  on-tertiary-fixed: '#002112'
  on-tertiary-fixed-variant: '#005233'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353534'
typography:
  headline-xl:
    fontFamily: EB Garamond
    fontSize: 40px
    fontWeight: '600'
    lineHeight: '1.25'
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: EB Garamond
    fontSize: 30px
    fontWeight: '600'
    lineHeight: '1.3'
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: EB Garamond
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.35'
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: EB Garamond
    fontSize: 20px
    fontWeight: '600'
    lineHeight: '1.4'
  body-lg:
    fontFamily: Manrope
    fontSize: 17px
    fontWeight: '400'
    lineHeight: '1.55'
  body-md:
    fontFamily: Manrope
    fontSize: 15px
    fontWeight: '400'
    lineHeight: '1.55'
  body-sm:
    fontFamily: Manrope
    fontSize: 13px
    fontWeight: '400'
    lineHeight: '1.55'
  label-lg:
    fontFamily: Manrope
    fontSize: 15px
    fontWeight: '600'
    lineHeight: '1.2'
  label-md:
    fontFamily: Manrope
    fontSize: 13px
    fontWeight: '500'
    lineHeight: '1.2'
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Manrope
    fontSize: 11px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: 0.06em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  margin: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style
The design system embodies a refined, high-end editorial aesthetic engineered for high-stakes content and digital asset orchestration. Merging pure black brutalist architecture with warm metallic accents, it prioritizes gravitas, quiet confidence, and tactile authority over decorative noise.

The audience consists of executive curators, high-ticket commerce operators, and luxury brand managers managing high-value inventory and exclusive publishing cycles. Every surface reflects bespoke craftsmanship: deep charcoal planes, hairline razor-sharp dividers, and targeted warm gold illumination. Micro-interactions are deliberate and fluid, instilling calm precision without visual clutter.

## Colors
The palette is built strictly for dark mode environments to maintain focus on curated visual media and metrics.

- **Background & Canvas**: Pure pitch `#000000` grounds the viewport, eliminating backlight bleed and creating absolute contrast.
- **Surfaces & Cards**: `#0C0C0C` provides a subtle charcoal lift, while elevated containers and form fields rely on `#141414`.
- **Primary Accent**: `#D6B25E` delivers an authentic, warm metallic gold tone for active focal points, primary actions, and hero callouts.
- **Secondary / Interactive Accent**: `#E8C877` acts as the hover/active state for gold surfaces, producing a lit-from-within sheen.
- **Structural Dividers**: Hairline `#222222` borders delineate boundaries without visual weight. Form controls adopt `#282828` for resting edges.
- **Typography Tokens**: `#F2F2F2` guarantees high-legibility primary reading contrast; `#8C8C8C` handles secondary metadata, metadata labels, and structural breadcrumbs.
- **Functional Semantics**:
  - Success: `#5FC490` (positive deltas, published items, verified records)
  - Warning: `#E0AA4A` (draft states, scheduled jobs, inventory alerts)
  - Danger: `#E2776D` (destructive operations, critical errors, expired sessions)

## Typography
The typographic hierarchy pairs classical high-fashion serif styling with geometric clarity.

Headlines employ a weighted classical serif to express prestige, editorial control, and executive clarity. Body, functional labels, tabular data, and control elements employ Manrope for crisp legibility against dark surfaces at smaller sizes.

Editorial and localization standards:
- Financials follow Indonesian standard: `Rp1.250.000` (no space between currency and numeral, period as thousands separator).
- Timestamps and scheduling elements display with WIB context (e.g., `14:30 WIB`).
- Uppercase styling is reserved exclusively for `label-sm` category headers, status pills, and short metric descriptors.

## Layout & Spacing
The layout follows a fixed navigation frame coupled with a fluid multi-column content area:

- **Navigation Shell**: A fixed 250px left rail pinned along the Y-axis, framed with a 1px vertical divider (`#222222`).
- **Main Canvas**: A fluid viewport offset by the 250px rail, structured with 12 fluid columns on desktop (breakpoints above 1024px), scaling with 24px (1.5rem) gutters and 32px (2rem) page margins.
- **Adaptive Breakpoints**:
  - Desktop (>1024px): 12 columns, fixed 250px sidebar.
  - Tablet (768px - 1023px): 8 columns, sidebar collapses to an 80px icon dock, margins scale to 24px.
  - Mobile (<767px): 4 columns, sidebar shifts off-canvas behind an overlay drawer, margin drops to 16px, gutters drop to 16px.
- **Vertical Rhythm**: Micro component gaps adhere strictly to multiples of 4px and 8px. Card content clusters use `space-md` (16px), while distinct structural sections utilize `space-xl` (40px).

## Elevation & Depth
Depth in this system is driven by tonal luminescence and hairline containment rather than heavy, blurry dropshadows:

- **Base Canvas**: Flat `#000000`.
- **Standard Surfaces**: Level-1 cards sit at `#0C0C0C` contained by crisp 1px borders (`#222222`).
- **Floating Overlays & Menus**: Modals, popovers, and dropdown menus utilize `#141414` backed by subtle structural boundaries (`#282828`) and a deep, low-opacity ambient drop: `0 20px 40px -10px rgba(0, 0, 0, 0.8)`.
- **Gilded Hero Accentuation**: Prominent KPI cards or active states employ an inner radial gradient wash: `linear-gradient(135deg, rgba(214, 178, 94, 0.12) 0%, rgba(12, 12, 12, 0) 65%)` overlaying the `#0C0C0C` surface.
- **Active Glow Effects**: High-priority interactive elements (e.g., primary buttons, focused inputs) trigger an ambient golden halo: `0 0 16px -2px rgba(214, 178, 94, 0.35)`.

## Shapes
Surfaces and controls balance tailored architectural structure with soft edges:

- **Primary Cards & Modals**: Fixed 16px radius (`rounded-lg` token implementation) softened with 1px hairline edges.
- **Inputs & Standard Controls**: 8px radius provides precise clickable feedback without appearing overly rounded.
- **Badges, Tags, & Status Pills**: Full rounded pill format (`9999px`) to create clear visual contrast against rectangular cards and inputs.

## Components

### Buttons
- **Primary**: Background `#D6B25E`, typography `#15120A` (weight 600). Padding: 10px 20px. Radius: 8px. Hover state shifts background to `#E8C877` paired with a soft gold glow (`0 0 18px rgba(214, 178, 94, 0.4)`).
- **Secondary**: 1px solid `#D6B25E` outline, transparent background, `#D6B25E` text. Hover state introduces a 10% gold background tint (`rgba(214, 178, 94, 0.1)`).
- **Ghost / Tertiary**: Transparent surface, `#8C8C8C` text. Hover transitions text to `#F2F2F2` with `rgba(255, 255, 255, 0.05)` background fill.

### Cards & Metric Containers
- Surface: `#0C0C0C`, border: 1px solid `#222222`, corner radius: 16px. Internal padding: 24px (`space-lg`).
- **Hero / Key Metric Card**: Overlaid with a top-left to bottom-right gold ambient gradient (`rgba(214, 178, 94, 0.14)` to transparent). Border highlights to `#38301E`.

### Badges & Status Chips
- Pill shape (`border-radius: 9999px`), 4px 12px padding, font size 11px uppercase (`label-sm`).
- **Success**: Border 1px solid `rgba(95, 196, 144, 0.3)`, text `#5FC490`, background `rgba(95, 196, 144, 0.08)`.
- **Warning**: Border 1px solid `rgba(224, 170, 74, 0.3)`, text `#E0AA4A`, background `rgba(224, 170, 74, 0.08)`.
- **Danger**: Border 1px solid `rgba(226, 119, 109, 0.3)`, text `#E2776D`, background `rgba(226, 119, 109, 0.08)`.
- **Neutral**: Border 1px solid `#282828`, text `#8C8C8C`, background `rgba(255, 255, 255, 0.04)`.

### Form Fields & Inputs
- Background `#141414`, border 1px solid `#282828`, text `#F2F2F2`, placeholder `#555555`.
- Radius: 8px. Padding: 12px 16px.
- **Focus State**: Border updates to `#D6B25E` with an external 2px focus ring outline (`rgba(214, 178, 94, 0.25)`).

### Selection Controls (Checkboxes & Radios)
- Box/Circle: 18px diameter, `#141414` background, `#282828` border.
- **Checked State**: Border and fill `#D6B25E`, displaying an obsidian check/dot (`#15120A`).

### Data Tables
- Header: `#8C8C8C` text, 12px uppercase tracking, bottom border 1px solid `#222222`. No heavy header backgrounds.
- Rows: Padding 16px Y-axis, border-bottom 1px solid `#1A1A1A`. Hover row shifts to background `#111111`.
- Container supports horizontal touch scroll with pinned column capabilities on responsive viewports.

### Navigation Sidebar
- Width: 250px fixed. Background `#000000`, right border 1px solid `#222222`.
- Nav links: Height 44px, radius 8px, `#8C8C8C` text with 16px left/right padding.
- **Active Nav Item**: Background linear gradient `linear-gradient(90deg, rgba(214, 178, 94, 0.15) 0%, rgba(214, 178, 94, 0) 100%)`, text `#F2F2F2`, coupled with an absolute 3px solid `#D6B25E` indicator bar anchored flush against the left boundary.