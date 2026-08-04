---
name: Onboarding flow architecture
description: How new users are onboarded in DAG Coach and how it connects to the engine
---

## Flow
New users land at `/onboarding` (a 5-step wizard) instead of `/rider-profile`.

Steps: 0=Welcome, 1=Name, 2=Goal (5 options), 3=Days, 4=Hours → `saveProfile()` → AuthGate redirects to `/(tabs)`.

## Profile defaults on onboarding completion
Fields NOT collected in onboarding get sensible defaults:
- `ftp`: '200' (standard beginner default)
- `trainingBackground`: '' (empty)
- `age`, `sex`, `weight`, `weightUnit`: '', '', '', 'kg'
- `workPattern`, `familyResponsibilities`, `bestTimeOfDay`, `interruptionFrequency`: ''
- `indoorOnly`: false, `zwiftUser`: false, `targetEvent`: ''

## AuthGate routing
```
!isLoggedIn → /login
isLoggedIn && !profile && !inOnboarding && !inProfile → /onboarding
isLoggedIn && profile && !inTabs && !inStack → /(tabs)
```
`/rider-profile` remains accessible directly from Settings for full profile editing.

## Goal mapping (onboarding → engine)
Onboarding presents 5 goals: fitness, faster, race, weightloss, wellbeing.
Engine supports 7 (adds sportive, return). Full 7 available in rider-profile.tsx.

**Why:** The existing rider-profile.tsx is a comprehensive form (good for editing) but overwhelming as a first-time experience. The 5-step onboarding asks only what the engine strictly needs.
**How to apply:** Do NOT remove rider-profile.tsx — it's still the edit surface from Settings. Only change the onboarding flow through onboarding.tsx.
