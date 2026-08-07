---
name: Coaching Engine
description: Architecture for the DAG Coach AI coaching engine — CoachContext assembly, LLM API call, local fallback, and sendMessage wiring.
---

## Architecture (current)

`sendMessage` in `AppContext.tsx`:
1. Appends user message to chat state immediately
2. Sets `isCoachTyping = true` (drives typing indicator in chat.tsx)
3. Assembles `CoachContext` from live React state
4. Calls `POST /api/coach` on the API server with `{ message, context }`
5. On success: uses LLM reply; on any error: falls back to local `coachReply()`
6. Appends coach message, sets `isCoachTyping = false`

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

## API Route

`POST /api/coach` in `artifacts/api-server/src/routes/coach.ts`:
- Validates request with full Zod schemas matching AppContext types
- Builds system prompt from CoachContext (profile, FTP zones, today's workout with
  exact watt targets, week plan, up to 10 most recent completed rides)
- Sends conversation history (recentChat) as prior turns for multi-turn continuity
- Model: `gpt-5.6-terra`, `max_completion_tokens: 512`
- Returns `{ reply: string }` or 503 on LLM failure
- Mounted at `/api/coach` (API server paths = ["/api"], so full path is `/api/coach`)

## Environment

`EXPO_PUBLIC_API_URL` — set to the Replit dev domain (no trailing slash, no path).
App uses: `${EXPO_PUBLIC_API_URL}/api/coach`

## Typing indicator

`isCoachTyping: boolean` added to `AppContextType`. `chat.tsx` uses this (not
`isLoading` which is auth-only) to show the animated typing bubble and disable send.

## Local fallback (`coachReply`)

Preserved in AppContext.tsx — rule-based regex intent dispatch, ~20 intents,
used when API is unreachable or returns an error. Console warns when fallback fires.

## Intent priority order (local fallback only)

1. Safety/wellbeing — stress, lowMotivation, mentalHealth/mood, cycle, injury
2. Plan-aware — preBriefing, postRide, fatigueIllness, weekOverview, workoutWhy, skipAdjust, greeting
3. Knowledge — ftpZones, zone2, nutrition, sleep, cadence, zwift, raceGoal, weightBody, busy
4. Fallback pool (5 responses, lightly plan-aware via todayWorkout)

## Key constraints

- `weekWorkouts` only covers Mon–Sun of current week (next week not visible to coach on Sun)
- `recentChat` is last 8 messages — LLM receives these as prior turns
- `completedRides` is lifetime but route caps to 10 most recent for prompt size
- No API keys or secrets exposed to client — all LLM calls happen server-side
- `coachReply` local fallback is intentionally preserved; never remove it

## Post-ride feedback data model

`CompletedRide` optional fields (backward-compatible):
- `rpe?: number` — 1–10
- `structuredFeeling?: string` — `excellent | good | as_expected | hard | exhausted | pain`
