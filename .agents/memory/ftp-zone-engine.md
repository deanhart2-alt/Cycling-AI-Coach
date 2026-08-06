---
name: FTP Zone Engine
description: Canonical Coggan 7-zone power zone engine for DAG Coach — location, API, and rules about where zone calculations must come from.
---

## Location

`artifacts/dag-coach/constants/ftpZones.ts`

Single source of truth for every FTP-based calculation in the app.

## Key exports

- `ZONES: readonly ZoneDef[]` — Coggan 7-zone definitions (Z1–Z7)
- `sanitiseFTP(raw)` — parse + clamp to 60–600 W; returns 200 for null/empty/"abc"
- `zoneForPower(watts, ftp)` → ZoneDef
- `wattsForZone(zone, ftp)` → `{ lo, hi }` (both inclusive)
- `calcTSS(durationMins, IF)` → rounded integer TSS
- `mkInterval(label, durationMins, ftp, pLo, pHi, cadLo, cadHi, isRecovery, description)` → IntervalSpec
- `fmtPct(pLo, pHi)`, `fmtWatts(lo, hi)`, `zoneFullLabel(zone, ftp)` — display helpers
- `WORKOUT_ZONE: Record<WorkoutType, ZoneDef>` — maps 'recovery'|'endurance'|'tempo'|'threshold'|'vo2max'|'rest' to zone
- `validateZones(ftpValues)` — returns printable validation table

## Zone boundaries (fraction of FTP)

| Zone | Name              | pLo  | pHi  |
|------|-------------------|------|------|
| Z1   | Recovery          | 0.00 | 0.55 |
| Z2   | Endurance         | 0.55 | 0.76 |
| Z3   | Tempo             | 0.76 | 0.91 |
| Z4   | Threshold         | 0.91 | 1.06 |
| Z5   | VO2max            | 1.06 | 1.21 |
| Z6   | Anaerobic Capacity| 1.21 | 1.51 |
| Z7   | Neuromuscular     | 1.51 | 9.99 |

pLo inclusive, pHi exclusive. Z7 pHi is 9.99 as open-upper sentinel.

## TSS formula

`TSS = (durationMins / 60) × IF² × 100`  [Coggan 2003]

## AppContext wiring

- Local `mkInterval` and `tss()` removed; replaced with imports from ftpZones.
- `generateWeekWorkouts` uses `sanitiseFTP(profile.ftp)` — not `parseInt || 200`.
- `coachReply` now includes actual zone watt targets when FTP/zones keywords matched.

## Onboarding flow (now 5 steps)

Step 5 is FTP collection — added between Hours (step 4) and "Build My Plan".
- Presets: 100, 125, 150, 175, 200, 225, 250, 275, 300, 325, 350 w
- "I don't know my FTP" card → uses 200 w
- Custom text input option
- Live Z2/Z4 watt preview as user selects a value
- Progress dots show 1–5 (was 1–4)

**Why:** Onboarding previously hardcoded `ftp: '200'` making every interval wrong for most riders. Now the selected value flows through `sanitiseFTP` into `saveProfile` → `generateWeekWorkouts`.

## workout-details.tsx

`intervalColor()` and `zoneName()` now use `zoneForPower()` from ftpZones — boundaries exactly match the engine (old inline thresholds were slightly off, e.g. 0.75 vs correct 0.76).

## Goals in onboarding

All 7 goals now shown (was 5). Added: sportive (🏔️ Sportive / Gran Fondo) and return (🌱 Return to riding).
