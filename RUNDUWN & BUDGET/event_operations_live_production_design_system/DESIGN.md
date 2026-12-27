---
name: Event Operations & Live Production Design System
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#45464d'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#76777d'
  outline-variant: '#c6c6cd'
  surface-tint: '#565e74'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#131b2e'
  on-primary-container: '#7c839b'
  inverse-primary: '#bec6e0'
  secondary: '#0051d5'
  on-secondary: '#ffffff'
  secondary-container: '#316bf3'
  on-secondary-container: '#fefcff'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#23005c'
  on-tertiary-container: '#9466ff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2fd'
  primary-fixed-dim: '#bec6e0'
  on-primary-fixed: '#131b2e'
  on-primary-fixed-variant: '#3f465c'
  secondary-fixed: '#dbe1ff'
  secondary-fixed-dim: '#b4c5ff'
  on-secondary-fixed: '#00174b'
  on-secondary-fixed-variant: '#003ea8'
  tertiary-fixed: '#e9ddff'
  tertiary-fixed-dim: '#d0bcff'
  on-tertiary-fixed: '#23005c'
  on-tertiary-fixed-variant: '#5516be'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: -0.01em
  body-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
    letterSpacing: -0.005em
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: 0em
  label-code-lg:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: -0.01em
  label-code-sm:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0em
  column-header:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.04em
  badge-status:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.02em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 0.5rem
  margin: 1rem
  space-xs: 0.125rem
  space-sm: 0.25rem
  space-md: 0.5rem
  space-lg: 0.75rem
  space-xl: 1rem
---

## Brand & Style

This design system is engineered for mission-critical event production, live broadcasting, and complex stage management. It combines the rigorous information density of enterprise spreadsheets with the fluid, focused ergonomics of modern engineering issue trackers. The interface serves show-callers, technical directors, stage managers, and event producers who must read, manipulate, and execute down-to-the-second cues under high-pressure, live-operating conditions.

The aesthetic philosophy is **Technical Precision Minimalist**:
- **Information over ornamentation:** Visual noise is aggressively eliminated to maximize viewport density and scanning speed.
- **Micro-elevation & structural boundaries:** Structural hairline borders partition continuous data grids without visual heaviness.
- **Operational confidence:** Semantically precise functional accents (emerald for verified execution, amber for pending standby/warnings, purple for talent and stage transitions) command instant attention against a deep slate foundation.
- **Dual-mode legibility:** Crisp on-screen rendering optimized for 12-hour operational shifts, paired with a dedicated monochrome/high-contrast engine for physical printouts and clipboards backstage.

## Colors

The system relies on an authoritative slate framework paired with high-contrast functional status indicators.

### Functional Palette Matrix
- **Base Canvas & Slate Neutral:**
  - Canvas Base: `#FFFFFF`
  - Canvas Subdued / Header Cells: `#F8FAFC`
  - Interactive Hover / Active Cell: `#F1F5F9`
  - Border Hairline / Grid Gridlines: `#E2E8F0`
  - Border Strong / Division Line: `#CBD5E1`
  - Text Primary: `#0F172A`
  - Text Secondary: `#475569`
  - Text Muted: `#94A3B8`

- **Primary & Interactive:**
  - Deep Slate Primary: `#0F172A` (command bars, primary buttons, structural chrome)
  - Focused / Selected State: `#2563EB` (selection outlines, active row indicators, focus rings)
  - Interactive Accent: `#3B82F6` (links, secondary active triggers, highlight states)
  - Accent Subtle Fill: `#EFF6FF` (row selection tint, selected cell backgrounds)

- **Semantic Operations:**
  - **Live / Verified / On-Track:** `#10B981` (background fill: `#ECFDF5`, border: `#A7F3D0`)
  - **Standby / Warning / Cue Attention:** `#F59E0B` (background fill: `#FFFBEB`, border: `#FDE68A`)
  - **Critical / Missed Cue / Error:** `#EF4444` (background fill: `#FEF2F2`, border: `#FECACA`)
  - **Stage Management / Talent / Speaker:** `#8B5CF6` (background fill: `#F5F3FF`, border: `#DDD6FE`)
  - **Audio / Video / Technical Cue:** `#06B6D4` (background fill: `#ECFEFF`, border: `#A5F3FC`)

### Print & Backstage Mode Rules
When the `print` or `high-contrast backstage` state is invoked:
- Backgrounds collapse to pure `#FFFFFF`.
- All borders drop to crisp 1px `#000000` or `#1E293B`.
- Status fills become hollow badges with 1.5px high-contrast solid borders and bold black typography to guarantee absolute fidelity on thermal, laser, and draft ink jet print engines.

## Typography

The typography system operates on two distinct engines:
1. **Inter** handles interface navigation, metadata, multi-line notes, script dialogues, and structural column headers. It provides neutral, uncompromised readability at tight leading.
2. **JetBrains Mono** enforces tabular rigor across run-of-show timestamps (e.g., `00:14:32:10`), segment durations (`+03:45`), teleprompter speeds, cue triggers (`CUE-104B`), and hardware channel mappings.

### Strict Typographic Discipline
- **Tabular Numerics:** All numerals in standard text must use `font-variant-numeric: tabular-nums` to ensure values align vertically down the spreadsheet column.
- **Case Hierarchy:** Column headers utilize uppercase styling with subtle letter spacing (`0.04em`) at `11px` to delineate metadata labels from editable content rows.
- **Vertical Density:** Line heights are clamped tightly between `1.2` and `1.38` to maximize vertical row capacity on 13-to-16-inch control-room displays.

## Layout & Spacing

The layout model is built on an uninterrupted, zero-margin edge-to-edge data workbench. It utilizes full-bleed horizontal containers, fixed toolbars, sticky grid headers, and collapsible side docks (cue details, script drawer, audio patch bay).

### Grid & Layout Principles
- **Dense Grid System:** Data grids expand to 100% viewport width without artificial page constraints. Standard cell row heights are systematically fixed at `32px` (compact) and `40px` (standard comfortable) to facilitate smooth virtualized scrolling.
- **Fixed & Sticky Anchors:**
  - Main Control Header: Fixed at `44px` height across the top.
  - Quick-Filter Toolbar: Sticky below the control bar at `36px` height.
  - Column Headers: Sticky at the top of the scrollable canvas with a persistent `1px` base border (`#CBD5E1`).
  - Cue Identity Column (Index + Cue # + Status): Sticky on the horizontal X-axis to keep essential context pinned during wide multi-column horizontal scrolling.
- **Responsive Adaptations:**
  - **Desktop (>1200px):** Multi-column run-of-show spreadsheet view with synchronized side drawer panels for media asset previews and live script feeds.
  - **Tablet (768px - 1199px):** Non-critical auxiliary columns (e.g., secondary notes, talent contact, redundant camera channels) auto-collapse into expandable disclosure rows. Sticky primary cue data remains anchored.
  - **Mobile / Field Device (<767px):** Transforms from spreadsheet mode into a single-column linear timeline feed of sequential cue cards optimized for vertical thumb scrolling and one-tap status toggling.

## Elevation & Depth

This system avoids deep blur dropshadows and organic lighting metaphors. Visual depth is established through **low-contrast outlines, tonal stacking, and high-frequency structural borders**.

### Elevation Hierarchy
1. **Layer 0 (Canvas Base - `#FFFFFF`):** Editable grid cells, primary table surface.
2. **Layer 1 (Subdued Structure - `#F8FAFC`):** Column header rows, pinned cue index columns, and cell group separators. Demarcated by a 1px solid `#E2E8F0` border.
3. **Layer 2 (Floating Overlays & Menus):** Cell formula bars, contextual right-click cue menus, and inline dropdown pickers. Styled with a crisp `0 1px 3px rgba(15, 23, 42, 0.08), 0 4px 12px rgba(15, 23, 42, 0.05)` shadow and bounded by a 1px `#CBD5E1` hairline outline.
4. **Layer 3 (Modal Sheet & Print Previews):** Heavy slate modal scrim (`rgba(15, 23, 42, 0.45)`) supporting high-density modals (Print Run-of-Show Setup, Import/Export CSV, Global Timeline Re-index) rendered on pure white backgrounds with a perimeter hairline border and a focused elevation shadow (`0 20px 25px -5px rgba(15, 23, 42, 0.15)`).
5. **Layer Active (Cell Focus Ring):** Zero shadow, replaced with a razor-sharp `2px solid #2563EB` boundary with an inset `1px solid #FFFFFF` offset, mirroring high-performance computational software.

## Shapes

The design system employs a **Soft (Level 1)** geometric standard to preserve a structured, tool-like precision.

### Application Rules
- **Grid Cells:** `0px` border-radius. Cells must interlock cleanly with adjacent 1px borders to maintain spreadsheet alignment.
- **Interactive Buttons & Form Inputs:** `0.25rem` (4px). Provides subtle tactility while preserving sharp visual rhythm.
- **Status Badges & Quick-Filter Chips:** `0.25rem` (4px). Never fully pill-shaped (`rounded-full`), preventing playful curves from degrading data density.
- **Modals & Drawers:** `0.5rem` (8px) on outer corners; internal panels stay at `0.25rem` (4px) or flush `0px`.

## Components

### 1. Data Grid & Spreadsheet Cells
- **Row Anatomy:** Rows maintain strict `32px` heights. Column dividers use `1px solid #E2E8F0`.
- **Selection State:** Active row displays a `#EFF6FF` tint with a `2px solid #2563EB` leftmost indicator bar. Multi-cell selections display a continuous `#2563EB` bounding frame with a transparent `rgba(37, 99, 235, 0.08)` fill.
- **Cell Editing:** Double-clicking triggers an inline input overlay that aligns pixel-for-pixel over the cell typography without layout shifts.

### 2. Status Badges & Cue Indicators
- **Format:** Micro-height (`20px`), compact horizontal padding (`6px`), font size `11px`, font weight `600`.
- **States:**
  - *Verified / Executed:* `#ECFDF5` background, `#047857` text, `#A7F3D0` border.
  - *Standby / Pending:* `#FFFBEB` background, `#B45309` text, `#FDE68A` border.
  - *Stage Management:* `#F5F3FF` background, `#6D28D9` text, `#DDD6FE` border.
  - *Technical / A/V:* `#ECFEFF` background, `#0E7490` text, `#A5F3FC` border.

### 3. Quick-Filter Chips
- **Geometry:** Height `26px`, border radius `4px`, padding `0 8px`, border `1px solid #E2E8F0`.
- **Interaction:** Inactive chips have a transparent background and `#475569` text. Active chips feature a deep slate fill (`#0F172A`) with `#FFFFFF` text and a monospaced count suffix (e.g., `Cameras [4]`).

### 4. Timecode & Run-of-Show Displays
- Rendered exclusively in `JetBrains Mono`.
- Sub-second delimiters (`:`) use a muted tone (`#94A3B8`) while numeric values use `#0F172A` to facilitate rapid visual parsing of hours, minutes, seconds, and frames.

### 5. Print Preview Modal & High-Contrast Printable Layout
- **Modal Framework:** Full-screen split view containing print parameter toggles on the left panel (column toggles, page breaks by act, font scaling) and an interactive 1:1 paginated preview on the right.
- **Print Engine Stylesheet:** Strips all colored backgrounds, applies `color-adjust: exact`, and translates all status tags to double-bordered high-contrast labels to ensure instant legibility under dim backstage red-light conditions.

### 6. Command Bar & Quick Actions
- Top-anchored utility bar housing global timekeeper clocks (Local Show Time, Target Duration, Over/Under Delta). Delta counters dynamically shift between `#10B981` (under/on-time) and `#EF4444` (running long).
- Buttons utilize a dense `28px` or `32px` vertical footprint with `13px` medium typography and strict icon-to-label alignment.