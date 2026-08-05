---
name: Design token system
description: Shared design constants in constants/design.ts — radius scale, padding, spacing, line height, section label style. All screens import D from this file.
---

## Token file: `artifacts/dag-coach/constants/design.ts`

Exports a single `D` object. Import as: `import { D } from '@/constants/design';`

## Radius scale
- `D.radius.xs = 6` — type/zone badges, small chips
- `D.radius.sm = 10` — icon boxes, minor UI
- `D.radius.md = 12` — inputs, check-in options, back buttons
- `D.radius.lg = 14` — primary cards, CTA buttons, day cards
- `D.radius.xl = 16` — large cards (check-in, workout actions), full-width buttons
- `D.radius.full = 999` — pills, avatar circles

## Spacing
- `D.cardPad = 18` — internal card padding
- `D.sectionGap = 28` — gap between major sections
- `D.statRowPad = 16` — paddingVertical on stat rows (Home, TodaysRide, WorkoutDetails, Settings)

## Typography
- `D.bodyLine = 20` — standard body text lineHeight
- `D.sectionLabel` — spread into StyleSheet for section headers: fontSize 11, fontWeight 600, letterSpacing 1.5, marginBottom 12, Inter_600SemiBold

## Why
Before this file, radii varied across 10/12/14/16 with no system. Inputs were 10, auth buttons 12, most cards 14/16. Now every screen imports D and the values are consistent everywhere.

## Applied changes per screen
- **Auth screens**: inputs 10→12, buttons 12→14, emoji success→Feather icon in circle
- **Home**: checkin options neutral border (removed per-color), tomorrow card left accent bar, FTP badge enlarged
- **Planner**: done state no blanket opacity (uses check + strikethrough), locked 0.4→0.5
- **Today's Ride**: notesCard 16→14, notesLabel unified to foreground, statRow D.statRowPad
- **Workout Details**: exportBtn 12→14, intervalBar 4→5px, legend now chip-style, kindBadgeText 9→10px
- **Complete Ride**: notesInput 12→14, backBtn 10→12, question 19→20px
- **Settings**: statsRow D.statRowPad, all sections D.radius.lg
- **Rider Profile**: Card borderRadius 12→14
