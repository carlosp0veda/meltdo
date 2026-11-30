---
name: Meltdo
description: Shared todos that sync across devices and work offline, in the Melt Studio brand.
source: app/globals.css
color-scheme: light dark # follows prefers-color-scheme

light:
  --canvas: "#f5f6f8"
  --surface: "#ffffff"
  --ink: "#333333"
  --ink-strong: "#101828"
  --muted: "#667085"
  --line: "#e7e9ee"
  --field: "#d0d5dd"
  --primary: "#2b337d"
  --primary-hover: "#232a6a"
  --primary-ink: "#ffffff"
  --danger: "#c4291c"
  --success: "#0e7c8a"

dark:
  --canvas: "#0d1028"
  --surface: "#151937"
  --ink: "#e8e9f3"
  --ink-strong: "#ffffff"
  --muted: "#a0a4c4"
  --line: "#252a52"
  --field: "#353b6b"
  --primary: "#27b5e9"
  --primary-hover: "#4cc3ef"
  --primary-ink: "#0d1028"
  --danger: "#ff8a7a"
  --success: "#5fd3e1"

brand: # logo stroke colors, same in both schemes
  --color-melt-sky: "#27b5e9"
  --color-melt-sun: "#fdb619"
  --color-melt-navy: "#2b337d"
  --color-melt-magenta: "#d13d96"
  --color-melt-red: "#e43425"
  --color-melt-orange: "#f36c21"
  --color-melt-teal: "#2ab9cb"
  --color-melt-graphite: "#4f4f4f"

type:
  --font-display: "Lexend, ui-sans-serif, system-ui, sans-serif"
  --font-sans: "Poppins, ui-sans-serif, system-ui, sans-serif"

shape:
  --radius-lg: 0.5rem # controls (Tailwind default)
  --radius-xl: 0.75rem # cards (Tailwind default)
  --shadow-card: "6px 3px 16px 1px rgb(16 24 40 / 0.05)"
---

# Meltdo design system

Quiet neutrals, with the Melt Studio logo colors used sparingly and each given one job. UI copy is in Spanish.

## Color

**Neutrals**, which swap between light and dark:

- `canvas`: page background, and hover fill for outline and ghost buttons
- `surface`: cards and fields
- `ink` / `ink-strong`: body text / headings
- `muted`: secondary text; placeholders use it at 70%
- `line` / `field`: card borders / input and outline-button borders
- `primary`: primary button. Navy in light mode, sky in dark mode, with `primary-ink` text on it
- `danger` / `success`: errors / confirmations

**Logo colors**, one job each:

| Color | Job |
| --- | --- |
| sky | focus, sharing, sync, text selection (28%) |
| magenta | status: to do |
| sun | status: in progress |
| teal | status: done |
| orange | offline |
| red | destructive; 10% tint on hover |
| navy | primary actions, light mode only. It disappears on dark backgrounds |
| graphite | wordmark text in light mode |

Avatars take a color from sky, magenta, orange, teal and red, chosen from the user's id so it stays the same on every device. `BrandStripe` shows all seven logo colors in logo order: sky, sun, navy, magenta, red, orange, teal.

## Type

- **Lexend** (`font-display`): headings, buttons, labels, wordmark. Page titles are bold, uppercase and `tracking-tight`, at `text-4xl` going up to `text-5xl`.
- **Poppins** (`font-sans`, weights 300–600): running text. Body is `text-sm`, metadata is `text-xs`, fields are 15px.
- **Wordmark:** `BrandMark` followed by "Melt" in light and "do" in semibold, with no space between them.

## Shape and depth

- Controls use `radius-lg` and are 44px tall (`h-11`). Small and icon buttons are 32px.
- Cards use `radius-xl`, a 1px `line` border, a `surface` fill and `shadow-card`. Empty states use a dashed `field` border and no shadow.
- Avatars, status dots and pills are fully round.

## States

- **Focus:** a 4px sky ring, at 35% on buttons, 20% on fields and 15% on cards (`focus-within`). Fields also get a sky border.
- **Invalid:** a `danger` border with a red ring at 15%.
- **Disabled:** 50% opacity, with pointer events off.

## Components

- `components/ui/Button.tsx`: variants `primary`, `outline`, `ghost` and `danger`; sizes `sm`, `md` and `icon`. Icon buttons always need an `aria-label`.
- `components/ui/Input.tsx`: `Input`, `Textarea`, and the shared `fieldClass`.
- `components/ui/Icons.tsx`: line icons with rounded caps and joins.
- `components/brand/`: `BrandMark`, `BrandStripe`, `Wordmark`.
