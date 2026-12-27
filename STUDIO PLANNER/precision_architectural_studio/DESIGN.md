---
name: Precision Architectural Studio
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
  on-surface-variant: '#bac9cc'
  inverse-surface: '#dfe2ee'
  inverse-on-surface: '#2c3039'
  outline: '#849396'
  outline-variant: '#3b494c'
  surface-tint: '#00daf3'
  primary: '#c3f5ff'
  on-primary: '#00363d'
  primary-container: '#00e5ff'
  on-primary-container: '#00626e'
  inverse-primary: '#006875'
  secondary: '#ffb86b'
  on-secondary: '#492900'
  secondary-container: '#ed9000'
  on-secondary-container: '#583300'
  tertiary: '#ffeac0'
  on-tertiary: '#3e2e00'
  tertiary-container: '#fec931'
  on-tertiary-container: '#6f5500'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#9cf0ff'
  primary-fixed-dim: '#00daf3'
  on-primary-fixed: '#001f24'
  on-primary-fixed-variant: '#004f58'
  secondary-fixed: '#ffdcbc'
  secondary-fixed-dim: '#ffb86b'
  on-secondary-fixed: '#2c1700'
  on-secondary-fixed-variant: '#683d00'
  tertiary-fixed: '#ffdf96'
  tertiary-fixed-dim: '#f3bf26'
  on-tertiary-fixed: '#251a00'
  on-tertiary-fixed-variant: '#594400'
  background: '#0f131c'
  on-background: '#dfe2ee'
  surface-variant: '#31353e'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: -0.005em
  body-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-md:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.03em
  label-xs:
    fontFamily: JetBrains Mono
    fontSize: 10px
    fontWeight: '400'
    lineHeight: 12px
    letterSpacing: 0.04em
  code-sm:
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
  margin: 0.75rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
---

## Brand & Style

This design system targets spatial architects, virtual studio planners, broadcast engineers, and set designers operating high-density 3D viewport applications. The aesthetic fuses high-precision CAD instrumentation with modern technical minimalism. The interface conveys total spatial fidelity, surgical control, and computational power.

Key characteristics:
- **Instrumentation Focus**: Minimalist, low-distraction dark workspaces where the 3D viewport content and spatial nodes command the optical center.
- **Engineered Restraint**: Tactical accents in hyper-focused electric cyan and energetic amber highlight active camera view cones, spatial warnings, and focal axes without light-polluting the workspace.
- **Tightly Controlled Hierarchy**: Micro-indicators, coordinate telemetry, and sub-pixel alignment lines emulate physical multi-monitor hardware consoles.

## Colors

The palette leverages pure deep slate tones to preserve dark adaptation during intensive lighting sessions, accented by laser-sharp chromatic indicators:

- **Canvas & Panels**: The root canvas operates at `#0B0F17` (Deep Obsidian Slate). Secondary side docks and inspector panels rest at `#131926`, with tertiary cards and nested tool headers at `#1E2638`. Structural delineation uses `#2E3B52` at low opacity.
- **Primary Accent (`#00E5FF` - Cyan Ray)**: Reserved for active tool selections, camera frustum outlines, primary vector paths, active coordinate handles, and committed states.
- **Secondary Accent (`#FF9F1C` - Focal Amber)**: Applied to camera targets, warnings, clipping plane boundaries, field-of-view (FOV) angles, and critical dimension lockouts.
- **Semantic Overlays**:
  - Positive / Validated: `#10B981` (Emerald) for legal clearance distances and collision-free bounds.
  - Alert / Occlusion: `#EF4444` (Crimson) for frustum blind spots and geometry intersections.

## Typography

The type stack combines clean Swiss structuralism with monospaced engineering precision:

- **Inter**: Drives all administrative navigation, panel titles, inspector tabs, and contextual tooltips. It delivers immediate legibility at dense interface scales.
- **JetBrains Mono**: Exclusively governs numeric telemetry, viewport coordinates ($X, Y, Z$), focal lengths ($mm$), sensor aspect ratios, rotation angles ($\theta$), and spatial tolerances. Tabular figures ensure no visual jitter during continuous scrub operations or real-time camera tracking.
- **Case Rules**: Spatial axes and telemetry labels ($X, Y, Z, FOV, CAM$) must remain uppercase with subtle letter-spacing.

## Layout & Spacing

A compact, multi-pane workbench layout maximizes viewport real estate while maintaining instant access to high-density inspectors:

- **Viewport Grid**: Supports split configurations (Single 3D Viewport, Quad-Split 2x2 for Top/Front/Side/Cam, and 1-Main/3-Sub views). Pane dividers feature 2px draggable split gutters.
- **Layout Rhythm**: Built around a tight 4px baseline sub-grid. Internal controls use `space-xs` (4px) and `space-sm` (8px) gaps to pack coordinate matrices, scrubbers, and layer toggles efficiently.
- **Panels**:
  - Left Tool Rail: Fixed 48px collapsed icon strip or 220px expanded asset dock.
  - Right Property Inspector: 320px fixed width with vertical scrolling for room zoning, lighting rigs, and lens profiles.
  - Bottom Timeline/Sequence Bar: Collapsible 180px shelf for multi-camera cue points and switcher automations.

## Elevation & Depth

This system avoids soft skeuomorphic shadows in favor of precise structural boundaries, subtle surface stacking, and optical glow:

- **Layer 0 (Canvas/Viewports)**: `#0B0F17`, unlit baseline plane with dynamic grid overlays.
- **Layer 1 (Docked Panels & Toolbars)**: `#131926` framed with a 1px continuous border (`#2E3B52` at 60% opacity).
- **Layer 2 (Floating HUDs & Viewport Overlays)**: `#1E2638` with `backdrop-filter: blur(8px)` and 85% alpha transparency, framed with a 1px border (`#2E3B52`).
- **Layer 3 (Modals & Context Menus)**: `#1A2234` with an ambient glow of `0 8px 24px rgba(0, 0, 0, 0.65)` and a sharp 1px border (`#00E5FF` at 30% opacity).
- **Active State Highlights**: Selected nodes and active cameras project a focused vector glow: `box-shadow: 0 0 12px rgba(0, 229, 255, 0.25)`.

## Shapes

The interface embraces an engineered, tactical contour. A `roundedness` level of `1` (Soft: 4px base radius) maintains tight geometric alignments and maximizes screen space.

- **Inputs, Buttons, and Inspector Cells**: 4px border radius ensures crisp grouping within tight forms.
- **Floating HUD Overlays & Tool Palettes**: 6px border radius (`rounded-lg`).
- **Status Pills, Coordinate Chips, and Axis Badges**: 2px micro-chamfers or pill variants strictly for camera state toggles ($REC, LIVE$).

## Components

### Buttons & Viewport Toggles
- **Primary Action**: Cyan-filled background (`#00E5FF`) with dark obsidian text (`#0B0F17`), weight 600. In hover, brightness shifts up with an outer cyan focus ring.
- **Ghost / Tool Button**: 32x32px square icons with `#1E2638` surface on hover and a 1px border. Selected tool displays `#00E5FF` outline and 15% cyan background fill.

### Coordinate & Vector Inputs (X, Y, Z Scrubbers)
- Grouped 3-field input locks with colored prefix badges ($X$: Crimson `#F87171`, $Y$: Emerald `#34D399`, $Z$: Cyan `#38BDF8`).
- Monospace numerals (`JetBrains Mono`, 11px) with drag-to-scrub cursor interaction and direct click-to-edit decimal input.

### Viewport Overlays & Camera Frustum HUD
- Floating top-right overlay displaying active camera metadata: sensor size, focal length (`35mm`), aperture (`f/2.8`), and framerate (`59.94 fps`).
- Integrated camera viewport selector buttons (Top Ortho, Perspective 3D, Cam A, Cam B, Cam C) with quick cut hotkey badges.

### Room Zoning Layout Inspector
- Collapsible accordions with 1px divider lines.
- Color-coded zoning chips (Production Floor, Lighting Grid, Audio Deadzone, Safety Buffer) paired with area readouts in metric meters squared ($m^2$).

### Form Controls (Checkboxes, Switches, Sliders)
- Checkboxes: 14x14px sharp squares, ticking with an electric cyan indicator.
- Sliders: 2px slim tracks in `#2E3B52`, cyan filled progression, with a 10px circular thumb that turns amber (`#FF9F1C`) when exceeding safe operational ranges.