---
name: Coaching Engine
description: Architecture and intent map for the DAG Coach AI coaching engine — CoachContext, handler functions, intent detector, and sendMessage wiring.
---

## Location

All engine code is inlined in `artifacts/dag-coach/context/AppContext.tsx`.
No separate file — kept in AppContext to avoid circular import with exported types.

## CoachContext (assembled in sendMessage)

```typescript
interface CoachContext {
  today: string;            // ISO 'YYYY-MM-DD'
  profile: RiderProfile | null;
  todayWorkout: Workout | null;
  weekWorkouts: Workout[];  // Mon–Sun of current week only
  completedRides: CompletedRide[];
  recentChat: ChatMessage[]; // last 8 messages
}
```

`sendMessage` assembles CoachContext using `getMondayOfWeek` (already at module scope), then calls `coachReply(content, ctx)` inside the 1,200 ms deferred callback. `withUser` (chat with user msg appended) is captured for `recentChat` before the timeout fires.

## Intent priority order (in coachReply)

1. Safety/wellbeing — stress, lowMotivation, mentalHealth/mood, cycle, injury → always first, no plan needed
2. Plan-aware — preBriefing, postRide, fatigueIllness, weekOverview, workoutWhy, skipAdjust, greeting
3. Knowledge — ftpZones, zone2, nutrition, sleep, cadence, zwift, raceGoal, weightBody, busy
4. Fallback pool (5 responses, lightly plan-aware via todayWorkout)

## Handler summary

| Handler | Key data used |
|---|---|
| handleGreeting | todayWorkout title/type |
| handlePreRideBriefing | title, type, durationMins, tss, warmup, intervals, cooldown, coachingObjective, nutritionNotes |
| handlePostRideDebrief | todayWorkout, completedRides (today's rpe + structuredFeeling), detectFatiguePattern on week rides, keyword fallback when no structured data |
| handleFatigueIllness | todayWorkout type → specific swap rec; computeWeekStats for TSS load context |
| handleWeekOverview | weekWorkouts sorted Mon–Sun, completedRides IDs, computeWeekStats |
| handleWorkoutWhy | coachingObjective, coachNotes, goalRationale(goal, type), tss label |
| handleSkipAdjust | todayWorkout type + TSS, tiered advice by session importance |
| handleFtpZones | sanitiseFTP(profile.ftp), wattsForZone for Z1–Z5 |

## Helper functions

- `fmtWorkoutType(type)` — human label for WorkoutType
- `workoutOneLiner(w)` — "Title (X min · ~Y TSS)"
- `nextPlannedSession(weekWorkouts, today)` — next non-rest session after today
- `goalRationale(goal, type)` — goal-specific rationale phrase, 7 goals × 5 types map
- `computeWeekStats(weekWorkouts, completedRides)` → `{ totalSessions, completedCount, remainingCount, totalTSS, earnedTSS, hardestRemaining }`
- `matchIntent` — object of (m: string) => boolean detectors for all intents

## Post-ride feedback data model (added Aug 2026)

`CompletedRide` now has two optional fields (backward-compatible, undefined on old rides):
- `rpe?: number` — 1–10 effort rating
- `structuredFeeling?: string` — one of: `excellent | good | as_expected | hard | exhausted | pain`

Pure interpretation logic lives in `utils/feedbackInterpreter.ts` (no React imports) — unit tested with Jest + ts-jest.
`handlePostRideDebrief` reads stored ride data first; falls back to keyword parsing of the chat message when no structured data is present. `pain` feeling returns a safety-only response with no further coaching content.

## Key constraints

- `weekWorkouts` only covers Mon–Sun of the CURRENT week. Next week's sessions are not visible to the coach for "preview tomorrow" if today is Sun.
- `recentChat` is the last 8 messages — used for light context continuity but the engine does NOT parse prior chat content programmatically.
- No external API calls — entirely local rule-based engine.
- All safety handlers (stress, mental health, injury, cycle) return immediately without plan context; this is intentional.
