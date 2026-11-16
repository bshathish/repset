---
name: Linen & Iron
colors:
  surface: '#fdf9f1'
  surface-dim: '#dddad2'
  surface-bright: '#fdf9f1'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f7f3ec'
  surface-container: '#f1ede6'
  surface-container-high: '#ece8e0'
  surface-container-highest: '#e6e2db'
  on-surface: '#1c1c17'
  on-surface-variant: '#444842'
  inverse-surface: '#31302c'
  inverse-on-surface: '#f4f0e9'
  outline: '#747872'
  outline-variant: '#c4c8c0'
  surface-tint: '#546253'
  primary: '#465446'
  on-primary: '#ffffff'
  primary-container: '#5e6c5d'
  on-primary-container: '#ddedda'
  inverse-primary: '#bccbb9'
  secondary: '#4d661f'
  on-secondary: '#ffffff'
  secondary-container: '#ceee96'
  on-secondary-container: '#536d24'
  tertiary: '#8b2f4e'
  on-tertiary: '#ffffff'
  tertiary-container: '#a94766'
  on-tertiary-container: '#ffe1e6'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d8e7d4'
  primary-fixed-dim: '#bccbb9'
  on-primary-fixed: '#121e13'
  on-primary-fixed-variant: '#3d4a3d'
  secondary-fixed: '#ceee96'
  secondary-fixed-dim: '#b3d17d'
  on-secondary-fixed: '#131f00'
  on-secondary-fixed-variant: '#364e06'
  tertiary-fixed: '#ffd9e0'
  tertiary-fixed-dim: '#ffb1c4'
  on-tertiary-fixed: '#3f001a'
  on-tertiary-fixed-variant: '#7e2545'
  background: '#fdf9f1'
  on-background: '#1c1c17'
  surface-variant: '#e6e2db'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 22px
    letterSpacing: -0.005em
  body-lg:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: -0.005em
  body-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  data-lg:
    fontFamily: JetBrains Mono
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.02em
  data-md:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: -0.01em
  data-sm:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '500'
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
  gutter: 1rem
  gutter-mobile: 0.75rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1.25rem
  space-xl: 2rem
---

## Brand & Style

This design system embodies the focused calm of an archival physical training log cross-pollinated with the high-velocity precision of modern keyboard-first productivity software. It serves dedicated athletes, lifters, and fitness minimalists who view training as practice rather than spectacle. The interface deliberately avoids gamified distractions, high-saturation rewards, and aggressive dark-mode tropes common to gym applications.

The design movement merges **Warm Editorial Minimalism** with **Tool-Grade Utility**:
- **Tactile Paper Quality:** Warm linen and parchment undertones evoke field notebooks, archival registers, and premium stationery.
- **Quiet Utility:** Dense, linear information design optimized for zero-latency numeric input during active sets.
- **Restrained Focus:** High optical whitespace paired with strict border structures creates clear spatial regions without heavy drop shadows.

## Colors

The palette is tuned exclusively for light mode to maintain the aesthetic of archival stationery and natural daylight.

### Canvas & Structure
- **Canvas Base:** `#FAFAF7` (warm linen tint; primary page surface)
- **Surface Elevation:** `#FFFFFF` (cards, floating sheets, modal surfaces)
- **Surface Muted / Row Hover:** `#F4F4EF` (table alternating rows, secondary button fills, input bases)
- **Hairline Border:** `#E8E8E2` (1px structure rules and cell separators)
- **Boundary Border:** `#D6D6CE` (active inputs, structural divider accents)

### Ink & Typography
- **Primary Ink:** `#332D2D` (warm near-black, high legibility without harsh contrast)
- **Muted Ink:** `#7A7872` (labels, inactive column headers, unit specifiers)

### Accents & Semantic Roles
- **Primary Olive-Sage:** `#5E6C5D` (active filters, primary buttons, primary toggles; Hover: `#4A5649`, Surface Tint: `#F4F6F3`)
- **Secondary Lime-Olive:** `#8FAC5C` (completion markers, target achievements, progression indicators; Tint: `#E7F0D1`)
- **Tertiary Wine-Rose:** `#A34261` (destructive actions, dropped sets, failure markers; Tint: `#FBF2F4`)

### Muscle Group Taxonomy
Use these dedicated pairs strictly as muted background chips and matching text tokens:
- **Chest:** `#ECC9D4` base with `#A34261` text
- **Shoulders:** `#F4E7DC` base with `#BC8B63` text
- **Triceps:** `#F9EAE1` base with `#A86343` text
- **Back:** `#CBD5C8` base with `#5E6C5D` text
- **Biceps:** `#E6F0CD` base with `#6D8847` text
- **Legs:** `#DAEEDA` base with `#3B453A` text

## Typography

The typographic hierarchy establishes clear boundaries between narrative content, interface utility, and logged workout metrics:

1. **Interface & Prose (Inter):** Used for workout titles, exercise names, navigation, notes, and instructions. Tight tracking (`-0.01em` to `-0.02em`) ensures optical density reminiscent of modern productivity interfaces.
2. **Numeric & Data Values (JetBrains Mono):** Mandated for all weights, rep counts, RPE figures, rest timers, set ordinals, and timestamps. Tabular figures align vertically across exercise tables without horizontal shifting during edits.
3. **Punctuation & Unit Placement:** Always render unit qualifiers (`kg`, `lbs`, `s`) in `data-sm` with `Muted Ink` (`#7A7872`) adjacent to primary numeric inputs.

## Layout & Spacing

The layout philosophy follows a restrained, fixed-column discipline designed to fit desktop tracking stations and single-column mobile viewports equally well.

- **Desktop (>= 1024px):** Centered max-width canvas (`780px` for workout logs; `1120px` for dashboard analytics) with a fluid 12-column subgrid, 1rem gutters, and 2rem outer margins.
- **Mobile (< 768px):** Single-column stacked layout with 1rem edge margins. Exercise entries convert from horizontal spreadsheet rows to compact modular cards.
- **Rhythm Discipline:** Component interior padding strictly uses `space-xs` (4px), `space-sm` (8px), and `space-md` (12px) to maintain a dense notebook feel. Layout sections separate at `space-lg` (20px) and `space-xl` (32px).

## Elevation & Depth

This design system avoids diffused drop shadows and dynamic lighting models entirely. Visual depth and separation are conveyed strictly through **tonal planes** and **micro-borders**:

- **Zero-Shadow Standard:** Cards, popovers, sheets, and active rows produce no ambient or directional drop shadows (`box-shadow: none`).
- **Hairline Framing:** Depth is achieved by placing `#FFFFFF` surface tiles over the `#FAFAF7` linen background, demarcated by a crisp `1px solid #E8E8E2` border.
- **Floating Overlays & Modals:** Modals and dropdown menus sit on `#FFFFFF` with a reinforced hairline border (`1px solid #D6D6CE`). A subtle neutral backdrop scrim (`rgba(51, 45, 45, 0.25)`) creates focal separation.
- **Active State Indication:** Focused rows, active inputs, and selected sets apply a 1px border shift from `#E8E8E2` to `#5E6C5D` or `#D6D6CE` alongside a background transition to `#F4F4EF`.

## Shapes

The shape vocabulary uses subtle, human-scale rounding that avoids sharp industrial aggression without resorting to bubbly forms:

- **Base Radius (0.25rem / 4px):** Applied to tabular input fields, set count chips, and discrete inline badges.
- **Component Radius (0.375rem to 0.5rem / 6px to 8px):** Applied to buttons, active set cards, and segmented control segments.
- **Container Radius (0.625rem / 10px):** Applied to major workout session containers, summary ledger cards, and modals.
- **No Full Pills:** Avoid pill shapes (`rounded-full`) except for numeric counter circles (e.g., set index indicators: 24×24px with centered mono text).

## Components

### Buttons
- **Primary:** Solid `#5E6C5D` background, `#FFFFFF` text, 6px border radius, no border, no shadow. Hover state `#4A5649`. Active state `#3B453A`.
- **Secondary / Ghost:** `#FFFFFF` background, `1px solid #E8E8E2` border, `#332D2D` text. Hover state `#F4F4EF` background, border `#D6D6CE`.
- **Destructive:** `#FBF2F4` tint background, `#A34261` text, `1px solid rgba(163, 66, 97, 0.2)` border.
- **Size Scale:** Compact height (32px to 36px), horizontal padding 12px, font size 13px Inter Medium.

### Input Fields & Numeric Cells
- **Text Inputs:** Background `#FFFFFF`, border `1px solid #E8E8E2`, corner radius 6px, font Inter 13px. Focus: border `1px solid #5E6C5D`, outline none.
- **Tabular Set Input (Weight/Reps):** Background `#F4F4EF`, border `1px solid transparent`, font JetBrains Mono 14px centered, corner radius 4px. Focus: background `#FFFFFF`, border `1px solid #5E6C5D`.

### Set Logging Row (Specialized Component)
- **Layout:** Grid aligned: `[Set Index] [Previous Metric] [Weight Input] [Reps Input] [RPE/Check Action]`.
- **Completed State:** Row shifts subtly to `#FAFAF7`, input text shifts to `#7A7872`, completion button renders with `#E7F0D1` background and `#8FAC5C` checkmark.
- **Divider:** Rows separated by `1px solid #E8E8E2`.

### Chips & Muscle Badges
- **Dimensions:** Height 22px, padding 2px 8px, corner radius 4px, typography `label-sm`.
- **Styling:** Soft pastel background with matched deep tone text as defined in the taxonomy (e.g., Chest: `#ECC9D4` background, `#A34261` text). No borders.

### Cards & Workout Blocks
- **Container:** Background `#FFFFFF`, border `1px solid #E8E8E2`, corner radius 8px, padding 16px.
- **Header:** Exercise title in `headline-sm`, subtitle/muscle tag in `label-sm`, trailing rest timer in `data-sm` (`#7A7872`).

### Checkboxes & Segmented Controls
- **Checkboxes:** 18×18px box, corner radius 4px, border `1.5px solid #D6D6CE`. Checked: `#8FAC5C` background, white check icon.
- **Segmented Control (e.g., kg / lbs, Reps / RPE):** Contained within a `#F4F4EF` track, border `1px solid #E8E8E2`, active segment `#FFFFFF` with hairline border and `#332D2D` text.