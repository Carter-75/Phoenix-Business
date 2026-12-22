# DESIGN.md: Spacing, Grid, and Type System

This file is the design rulebook for the Phoenix Websites AI frontend
(`frontend/`). Every agent and every edit follows it. It exists so spacing
stays consistent after the edit that introduced it is forgotten.

## What was adopted, and what was not

Adopted on Dec 22, 2026: the Microsoft Fluent 2 spacing system only. That
means the spacing scale, the grid spec, the type ramp sizes, and the
component spacing rules below, distilled into tokens in
`frontend/tailwind.config.js` and in the `:root` variables in
`frontend/src/styles.css`.

Not adopted: Fluent colors, Fluent fonts (Segoe), Fluent components, and
the Microsoft look. The Phoenix brand is unchanged: obsidian black
background, fire orange `#FF4D00`, ember orange `#EA580C`, flame red
`#DC2626`, off-white and zinc neutrals, Inter for body text, Syne for
display type.

Sources, checked against the live spec on Dec 22, 2026:

- Layout, global spacing ramp, grid, breakpoints:
  https://fluent2.microsoft.design/layout
- Typography, web type ramp:
  https://fluent2.microsoft.design/typography

## Spacing scale (the global spacing ramp)

Base unit: 4px. Every padding, margin, gap, and space value in the
frontend comes from this ramp, or from the extended layout steps below.
The values 2, 6, and 10 sit off the 4px grid on purpose: Fluent includes
them so icon padding can align to the grid.

| Fluent token | Value | Tailwind step | CSS variable |
| --- | --- | --- | --- |
| sizeNone | 0 | 0 | --space-none |
| size20 | 2px | 0.5 | --space-20 |
| size40 | 4px | 1 | --space-40 |
| size60 | 6px | 1.5 | --space-60 |
| size80 | 8px | 2 | --space-80 |
| size100 | 10px | 2.5 | --space-100 |
| size120 | 12px | 3 | --space-120 |
| size160 | 16px | 4 | --space-160 |
| size200 | 20px | 5 | --space-200 |
| size240 | 24px | 6 | --space-240 |
| size280 | 28px | 7 | --space-280 |
| size320 | 32px | 8 | --space-320 |
| size360 | 36px | 9 | --space-360 |
| size400 | 40px | 10 | --space-400 |
| size480 | 48px | 12 | --space-480 |
| size520 | 52px | 13 | --space-520 |
| size560 | 56px | 14 | --space-560 |

### Extended layout steps

Section level spacing (page sections, hero blocks, large layout gaps)
continues past 56px in multiples of 4px, using the standard Tailwind
steps: 64, 80, 96, 112, 128, 144, 160, 176, 192, 208, 224, 240, 256, 288,
320, 384 (Tailwind steps 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60,
64, 72, 80, 96). Extended steps are for layout spacing only, never for
padding inside a component.

### No off-ramp steps

Spacing uses scale values only. Tailwind's 3.5 step is 14px, which is not
on the Fluent ramp, and it is not allowed for spacing: no exceptions, for
existing code or new code. Where 14px looks like the right size, pick
12px (step 3) or 16px (step 4) by context instead.

### Hairlines

1px is not on the ramp. For a true 1px hairline (grid divider gaps,
optical icon nudges, hairline offsets), use Tailwind's px utilities
(`gap-px`, `top-px`, `-ml-px`, and friends) instead of an arbitrary value.

## Grid spec

From the Fluent 2 layout page:

- 12 columns. Columns divide into halves, thirds, fourths, and sixths.
- Gutters: the negative space between columns. Gutter width is a multiple
  of the 4px base unit and can change per breakpoint. Site standard
  gutter: 24px (size240, `--grid-gutter`).
- Margins: the space outside the columns. Fixed or percentage based, and
  can change per breakpoint. Page margins come from the ramp.
- Regions: groupings of columns that form one element of a composition.
  The most important content takes the biggest regions.

Fluent size classes (reference frame for responsive decisions):

| Size class | Range |
| --- | --- |
| small | 320 to 479px |
| medium | 480 to 639px |
| large | 640 to 1023px |
| x-large | 1024 to 1365px |
| xx-large | 1366 to 1919px |
| xxx-large | 1920px and up |

The site keeps its existing Tailwind breakpoints (sm 640, md 768, lg 1024,
xl 1280, 2xl 1536). The Fluent size classes are the reference frame for
deciding how a layout should respond, not a second breakpoint system.

## Type ramp (sizes only)

From the Fluent 2 typography page, web ramp. Fonts stay Inter (text
roles) and Syne (title and display roles). Available as Tailwind tokens
(`text-fluent-*`) in `tailwind.config.js` and as `--type-*` variables in
`styles.css`.

| Role | Weight | Size / Line height | Tailwind token |
| --- | --- | --- | --- |
| Caption 2 | Regular 400 | 10px / 14px | text-fluent-caption-2 |
| Caption 2 Strong | Semibold 600 | 10px / 14px | text-fluent-caption-2-strong |
| Caption 1 | Regular 400 | 12px / 16px | text-fluent-caption-1 |
| Caption 1 Strong | Semibold 600 | 12px / 16px | text-fluent-caption-1-strong |
| Caption 1 Stronger | Bold 700 | 12px / 16px | text-fluent-caption-1-stronger |
| Body 1 | Regular 400 | 14px / 20px | text-fluent-body-1 |
| Body 1 Strong | Semibold 600 | 14px / 20px | text-fluent-body-1-strong |
| Body 1 Stronger | Bold 700 | 14px / 20px | text-fluent-body-1-stronger |
| Subtitle 2 | Semibold 600 | 16px / 22px | text-fluent-subtitle-2 |
| Subtitle 2 Stronger | Bold 700 | 16px / 22px | text-fluent-subtitle-2-stronger |
| Subtitle 1 | Semibold 600 | 20px / 26px | text-fluent-subtitle-1 |
| Title 3 | Semibold 600 | 24px / 32px | text-fluent-title-3 |
| Title 2 | Semibold 600 | 28px / 36px | text-fluent-title-2 |
| Title 1 | Semibold 600 | 32px / 40px | text-fluent-title-1 |
| Large Title | Semibold 600 | 40px / 52px | text-fluent-large-title |
| Display | Semibold 600 | 68px / 92px | text-fluent-display |

The ramp is a reference scale for new text styles. The site's existing
fluid headline classes (`.fluid-h1`, `.fluid-h2`, `.fluid-h3`) are brand
display type and are not replaced by it.

## Component spacing rules

Fluent applies spacing at three levels. Site rules, built on the ramp:

- Component spacing (inside one component: icon to label, label to field,
  text lines in a card): the small end of the ramp, 2 to 12px. Smaller
  spacers keep related elements grouped.
- Pattern spacing (repeated blocks: card grids, list rows, form groups):
  16 to 24px, the same value repeated so the pattern reads as one rhythm.
- Layout spacing (between sections and major regions): 32px and up,
  using the extended layout steps at page scale.
- Section padding follows `.section-padding` in `styles.css` (py-16 px-4,
  sm:py-32 sm:px-16, lg:py-56 lg:px-32). New sections use it or match it.
- Card padding follows `.glass-card` (p-5, sm:p-12, lg:p-20). New cards
  match it.
- Touch targets: Fluent's minimum for web is 44 by 44px. Interactive
  elements smaller than that need spacing around them that brings the
  effective target to 44px.
- Spacing can grow at larger breakpoints (Fluent responsive spacing), but
  it always lands on ramp values at every breakpoint.

## Rounding policy

When an existing off-ramp value has to move to the scale:

1. Snap to the nearest ramp value.
2. On an exact tie, pick the candidate that is a multiple of 8 (for
   example 14 goes to 16, 22 goes to 24, 26 goes to 24, 30 goes to 32).
3. If a value is structural (changing it breaks alignment, an animation,
   or a deliberate optical adjustment), keep it and record it as an
   exception in the commit message and in this file.

## Exceptions policy

Out of scope for snapping, always:

- Decorative positioning: percentage offsets and large offsets that place
  background art (for example the glow orbs at `top-[-10%]`).
- Transforms and animation values (translate, scale, blur, keyframes).
- Media sizes: widths and heights of images, videos, icons, and canvases.
- Borders, radii, shadows, and letter spacing.
- Dynamic or computed styles: Angular `[style.*]` and `[ngStyle]`
  bindings, and inline styles set from component state.
- Em based optical adjustments tied to the current font size.

Standing exceptions recorded by the Dec 22, 2026 conversion pass:

- `mr-[-0.1em]` on the Connect label in the navbar: an em based optical
  adjustment that compensates for the label's wide letter tracking. It
  scales with the font size, so a px snap would break it at other sizes.
- Percentage positioned glow orbs in page heroes (top, left, right,
  bottom in percent): decorative positioning, not spacing.
- Boot skeleton bars in `frontend/src/index.html` keep their inline
  styles: the skeleton paints before the app stylesheet loads, so it is
  styled by its own style block and inline styles on purpose. Its spacing
  still follows the ramp (its one off-ramp value, a 30px margin, was
  snapped to 32px in place during the conversion).

## Rules for future edits

1. Spacing values come from the ramp (or the extended layout steps) only.
   Use the standard Tailwind step or the `--space-*` variables.
2. No new arbitrary pixel spacing classes (no `p-[13px]`, no
   `mt-[22px]`). If a value is not on the scale, the design is wrong, not
   the scale.
3. No new inline spacing styles (`style="margin-bottom: ..."`). Use a
   spacing class.
4. New text styles use the type ramp roles where they fit.
5. If a change truly needs an exception, keep it, and record it in this
   file in the same commit.
