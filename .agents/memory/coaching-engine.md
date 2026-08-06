---
name: Coaching engine module
description: Architecture of the isolated coach/ module extracted from AppContext — handler types, public API, test setup, and extension points.
---

## Rule
The coaching engine lives entirely in `artifacts/dag-coach/coach/`. AppContext contains NO coaching logic.

## Structure
```
coach/
  types.ts          — CoachContext, WeekStats, Intent union, CoachHandler type
  format.ts         — fmtWorkoutType, workoutOneLiner, goalRationale
  analysis.ts       — computeWeekStats, nextPlannedSession (pure functions)
  intents.ts        — matchIntent (named regex testers), detectIntent → Intent
  context.ts        — buildCoachContext({ today, profile, workouts, completedRides, chatMessages })
  index.ts          — getCoachReply(message, ctx): Promise<string>; HANDLERS registry
  handlers/
    safety.ts       — stress, lowMotivation, mentalHealth, cycle, injury
    greeting.ts
    preBriefing.ts
    postRide.ts
    fatigue.ts
    weekOverview.ts
    workoutWhy.ts
    skipAdjust.ts
    ftpZones.ts
    knowledge.ts    — zone2, nutrition, sleep, cadence, zwift, race, weight, busy
  __tests__/
    fixtures.ts     — buildMockContext(), buildMockWorkout(), buildCompletedRide()
    intents.test.ts
    analysis.test.ts
    handlers.test.ts
```

## CoachHandler type
`(ctx: CoachContext, message: string) => string`

To replace ANY handler with an LLM call, change just the function body in `handlers/` and register in `HANDLERS` in `coach/index.ts`. No other code changes needed.

## Why
AppContext was 1,556 lines with the coaching engine fully inline. Extraction isolates concerns, enables unit testing without React Native, and creates a clean LLM upgrade path where each handler is independently swappable.

## How to apply
- New coaching behaviours: add a handler file in `coach/handlers/`, add an `Intent` variant to `types.ts`, add a matcher to `intents.ts`, register in `HANDLERS` in `index.ts`.
- Tests: `pnpm --filter @workspace/dag-coach run test` — jest 29.x with ts-jest, node environment, no React/Native deps needed.

## Key rules
- `zone2` must be checked BEFORE `ftpZones` in detectIntent — "zone 2" matches `zone \d` in ftpZones regex.
- Domain types (RiderProfile, Workout, etc.) live in `types/training.ts`; AppContext re-exports them for backward compat.
- `getMondayOfWeek` lives in `utils/dates.ts`; imported by both AppContext plan engine and coach/context.ts.
- `buildCoachContext` and `getCoachReply` imported in AppContext; `sendMessage` uses `async setTimeout` callback to support async handlers.
- Metro config excludes istanbul-lib-source-maps temp dirs (ENOENT watch error after jest install).
