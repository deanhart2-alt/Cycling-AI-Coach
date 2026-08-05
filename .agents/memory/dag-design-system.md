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
- **Tab bar** — active=T.colors.pink (interactive/selected), inactive=rgba(255,255,255,0.40); no border
- **PrimaryButton** — height 60 (generous tap target), T.radius.xl (28) — fully rounded
- **SecondaryButton** — height 56, T.radius.xl
- **Card padding** — T.space.lg (24) throughout; section gaps T.space.xl (32)

## Architecture

Single source of truth: `constants/theme.ts` — exports `T` object with colours, spacing, radius, shadow, and typography tokens.

Components live in `components/dag/` with barrel export at `components/dag/index.ts`.

Old files (`constants/colors.ts`, `constants/design.ts`) kept for backward-compat with secondary screens; new code imports only from `@/constants/theme`.

## Colour Hierarchy (strict — never break)

1. **Gradient** `['#FF008C','#FF7A00','#FFD400']` with `locations=[0,0.55,1.0]` — ONE element per screen; horizontal L→R
2. **Orange** `#FF7A00` — accent dots, borders, active states
3. **Pink** `#FF008C` — interactive elements only (buttons, tabs, links, selected states)
4. **Yellow** `#FFD400` — status only (TODAY, Online, badges, achievements)
5. **White** `#FFFFFF` — text and icons
6. **Black** `#050505` — background; `#111111` — card surfaces

**THE CRITICAL RULE — rgba-over-black is banned:**
- `rgba(orange, 0.30)` over `#050505` = `#501E04` — dark brown/burgundy ✗
- `rgba(orange, 0.22)` over `#050505` = `#371600` — near-black with red cast ✗
- Card surfaces MUST be literal `#111111` — never a low-opacity rgba tint over black
- The ONLY rgba-over-black allowed: `rgba(255,255,255,…)` white overlays (no red cast)

Never use: green, blue, purple, red, burgundy, maroon, wine-red.

## Key Token Values (current, correct)

- `T.colors.background = '#050505'`
- `T.colors.surface = '#111111'` — literal dark grey, zero red cast
- `T.colors.surfaceElevated = '#1A1A1A'`
- `T.colors.surfaceDark = 'rgba(0, 0, 0, 0.28)'`
- `T.colors.pink = '#FF008C'`
- `T.colors.orange = '#FF7A00'`
- `T.colors.yellow = '#FFD400'`
- `T.colors.gradient = ['#FF008C','#FF7A00','#FFD400']` (3 stops)
- `T.colors.gradientLocations = [0, 0.55, 1.0]`
- `DAG.warmCard = DAG.orangeCard = '#111111'`

## LinearGradient usage rule

Every `LinearGradient` using the brand gradient passes both `colors` AND `locations`:
```tsx
<LinearGradient
  colors={T.colors.gradient as [string, string, ...string[]]}
  locations={T.colors.gradientLocations}
  start={T.colors.gradientStart}
  end={T.colors.gradientEnd}
/>
```

## Components and Rules

| Component | Rule |
|-----------|------|
| `HeroCard` | ONE per screen; gradient background; muted=true for done/rest states. NOT used by WorkoutCard. |
| `WorkoutCard` | Embeds LinearGradient DIRECTLY — no HeroCard wrapper, no parent backgroundColor. heroCard style = layout only (borderRadius/padding/margin/overflow). Colors hardcoded as `['#FF00A8','#FF7A00','#FFD400']`. |
| `StandardCard` | `#111111` surface; 90% of cards; no visible borders |
| `StatTile` | Metric tile (value+label) on `#111111` surface; flex:1 by default |
| `PrimaryButton` | Solid pink; white text; main CTA only |
| `SecondaryButton` | Dark surface; orange text; non-destructive secondary actions |
| `StatusBadge` | Yellow only; dot prop for inline status (Online); pill for TODAY |
| `SectionHeader` | Muted uppercase label; use marginTop on parent for spacing |
| `ProfileCard` | Gradient card; counts as the one HeroCard on Settings |
| `SettingRow` | icon + label + sub + optional right slot; wrap in StandardCard |
| `CoachBubble` | coach=`#111111` bubble + pink→orange accent strip; user=pink-surface |

## Static Build — CRITICAL

The user accesses the app at `f9o.expo.spock.replit.dev` which serves a **pre-built static bundle** from `artifacts/dag-coach/static-build/`, NOT the Metro dev server. Source code changes do NOT appear at this URL until `pnpm --filter @workspace/dag-coach run build` is run. Always rebuild after colour/code changes.

## Home screen hardcoded values (index.tsx)

All colours in `app/(tabs)/index.tsx` are hardcoded — no token imports — to prevent stale-bundle mismatch:
- Page background: `#000000`
- FTP tile: `backgroundColor: '#FF7A00'`
- Check-in card: `backgroundColor: '#111111'`
- Tomorrow card: `backgroundColor: '#111111'`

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
