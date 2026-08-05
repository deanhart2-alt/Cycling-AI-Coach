---
name: DAG Design System
description: Design token system and reusable components for the DAG Coach app — covers architecture, component APIs, and strict colour hierarchy rules.
---

## Polish pass decisions (completed)

- **8pt spacing grid** — space.xs=4 sm=8 md=16 lg=24 xl=32 xxl=48 (all screens use T.space.*)
- **Larger radius** — xs=8 sm=12 md=16 lg=20 xl=28 (feels modern, not boxy)
- **No borders** — elevation + background contrast creates all card separation; borderTopWidth=0 on tab bar
- **Typography** — section headers reduced from 700→600; caption from 500→400; only hero titles use 700
- **Animations** — HeroCard: mount fade+translateY, press scale 0.97; StandardCard: AnimatedTouchable press scale 0.97; PrimaryButton: activeOpacity=0.82 with pink shadow
- **Tab bar** — active=T.colors.pink (interactive/selected), inactive=T.colors.textDim; no border
- **PrimaryButton** — height 60 (generous tap target), T.radius.xl (28) — fully rounded
- **SecondaryButton** — height 56, T.radius.xl
- **Card padding** — T.space.lg (24) throughout; section gaps T.space.xl (32)

## Architecture

Single source of truth: `constants/theme.ts` — exports `T` object with colours, spacing, radius, shadow, and typography tokens.

Components live in `components/dag/` with barrel export at `components/dag/index.ts`.

Old files (`constants/colors.ts`, `constants/design.ts`) kept for backward-compat with secondary screens; new code imports only from `@/constants/theme`.

## Colour Hierarchy (strict — never break)

1. **Gradient** `['#FF0366','#FF4500','#FF8C00','#FCCC02']` with `locations=[0,0.08,0.55,1]` — ONE element per screen; horizontal L→R
2. **Orange** `#FF6600` — default card surface as rgba tint
3. **Pink** `#FF0366` — interactive elements only (buttons, tabs, links, selected states, errors)
4. **Yellow** `#FCCC02` — status only (TODAY, Online, badges, achievements)
5. **White** `#FFFFFF` — text and icons
6. **Black** `#050505` — background

Never use: green, blue, purple, red, burgundy, maroon, wine-red, or any colour that reads as dark red.
Surface tints MUST use actual brand colours — never darken with a red/brown cast.

**Why (root cause of all red/burgundy appearances):**
- `#FF0366` (pink, B=102) → any orange (B=0): sRGB midpoint = R:255,G:35,B:51 = RED
- Fix: add explicit orange-red stop at location=0.08 — red zone is only 4% wide (invisible)
- Surface rgba on near-black background: opacity must be ≥0.26 or the tint reads as dark maroon
- `#1C1000` (old warmCard hex) = dark maroon — banned permanently

## Key Token Values

- `T.colors.background = '#050505'`
- `T.colors.surface = 'rgba(255, 102, 0, 0.30)'` (90% of cards — bright orange tint)
- `T.colors.surfaceElevated = 'rgba(255, 102, 0, 0.44)'`
- `T.colors.surfaceDark = 'rgba(0, 0, 0, 0.28)'`
- `T.colors.pink = '#FF0366'` (pixel-sampled from logo D letter)
- `T.colors.orange = '#FF6600'` (bright orange for surfaces/UI)
- `T.colors.yellow = '#FCCC02'` (pixel-sampled from logo ring/G area)
- `T.colors.gradient = ['#FF0366','#FF4500','#FF8C00','#FCCC02']` (4 stops)
- `T.colors.gradientLocations = [0, 0.08, 0.55, 1.0]` (MUST be passed to every LinearGradient)
- `DAG.warmCard = DAG.orangeCard = 'rgba(255, 102, 0, 0.26)'` (NOT #1C1000)

## LinearGradient usage rule

Every `LinearGradient` that uses the brand gradient MUST pass both `colors` AND `locations` props:
```tsx
<LinearGradient
  colors={T.colors.gradient as [string, string, ...string[]]}
  locations={T.colors.gradientLocations}
  start={T.colors.gradientStart}
  end={T.colors.gradientEnd}
/>
```
Omitting `locations` causes the sRGB red zone to appear at ~50% of the gradient width.

## Components and Rules

| Component | Rule |
|-----------|------|
| `HeroCard` | ONE per screen; gradient background; muted=true for done/rest states |
| `StandardCard` | Dark surface; 90% of cards; no visible borders |
| `StatTile` | Metric tile (value+label) on orange surface; flex:1 by default |
| `PrimaryButton` | Solid pink; white text; main CTA only |
| `SecondaryButton` | Dark surface; orange text; non-destructive secondary actions |
| `StatusBadge` | Yellow only; dot prop for inline status (Online); pill for TODAY |
| `SectionHeader` | Muted uppercase label; use marginTop on parent for spacing |
| `ProfileCard` | Gradient card; counts as the one HeroCard on Settings |
| `SettingRow` | icon + label + sub + optional right slot; wrap in StandardCard |
| `CoachBubble` | coach=dark+orange-border; user=pink-surface |
| `WorkoutCard` | Home-screen hero workout; wraps HeroCard internally |

## AppContext API (confirmed types)

- `chatMessages: ChatMessage[]` (not `messages`)
- `workouts: Workout[]`
- `completedRides: CompletedRide[]` — has: workoutId, date, feeling, notes (NO actualLoad, NO tss)
- `saveProfile(profile: RiderProfile): Promise<void>` (not `updateProfile`)
- `getWorkoutForDate(date: string): Workout | undefined` (returns undefined, not null)
- `isRideCompleted(workoutId: string): boolean`

## ThemeContext API (confirmed types)

- `isDark: boolean`
- `setThemeMode(mode: 'dark'|'light'|'system'): void` (not `toggleTheme`)
- `units: 'metric' | 'imperial'`
- `setUnits(u: Units): void`

## Secondary screens status

Screens still using old color system (backward-compat via colors.ts):
- `app/login.tsx`, `app/create-account.tsx`, `app/set-password.tsx`, `app/forgot-password.tsx`
- `app/todays-ride.tsx`, `app/workout-details.tsx`, `app/complete-ride.tsx`
- `app/onboarding.tsx`, `app/rider-profile.tsx`

**Why:** These import `D` from `@/constants/design` and `useColors()` — still works, just not on the new design system yet.

## Tab screens status

All 4 main tabs fully refactored:
- `app/(tabs)/index.tsx` — uses WorkoutCard, SectionHeader, StandardCard, StatTile
- `app/(tabs)/planner.tsx` — uses HeroCard, StandardCard, SectionHeader, StatusBadge
- `app/(tabs)/chat.tsx` — uses CoachBubble, StatusBadge
- `app/(tabs)/settings.tsx` — uses ProfileCard, StatTile, SectionHeader, SettingRow, StandardCard, SecondaryButton
