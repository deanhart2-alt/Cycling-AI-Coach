/**
 * Workout analysis functions.
 * Pure — no side-effects, no React imports. Fully unit-testable.
 */

import type { Workout, CompletedRide, WorkoutType } from '../types/training';
import type { WeekStats } from './types';

// ── Session navigation ────────────────────────────────────────────────────────

/**
 * Returns the next non-rest planned session after `today`
 * within the provided week workout list.
 */
export function nextPlannedSession(
  weekWorkouts: Workout[],
  today: string,
): Workout | null {
  return (
    weekWorkouts
      .filter(w => w.date > today && w.type !== 'rest')
      .sort((a, b) => a.date.localeCompare(b.date))[0] ?? null
  );
}

// ── Week statistics ───────────────────────────────────────────────────────────

const TYPE_PRIORITY: WorkoutType[] = [
  'vo2max', 'threshold', 'tempo', 'endurance', 'recovery',
];

/**
 * Computes load and completion stats for the current week.
 * `completedRides` is the full lifetime set — filtering to "this week"
 * is done by matching workoutId against weekWorkouts.
 */
export function computeWeekStats(
  weekWorkouts: Workout[],
  completedRides: CompletedRide[],
): WeekStats {
  const nonRest      = weekWorkouts.filter(w => w.type !== 'rest');
  const completedIds = new Set(completedRides.map(r => r.workoutId));

  const completedThisWeek = nonRest.filter(w => completedIds.has(w.id));
  const remaining         = nonRest.filter(w => !completedIds.has(w.id));

  const hardestRemaining =
    [...remaining].sort(
      (a, b) => TYPE_PRIORITY.indexOf(a.type) - TYPE_PRIORITY.indexOf(b.type),
    )[0] ?? null;

  return {
    totalSessions:    nonRest.length,
    completedCount:   completedThisWeek.length,
    remainingCount:   remaining.length,
    totalTSS:         nonRest.reduce((s, w) => s + w.tss, 0),
    earnedTSS:        completedThisWeek.reduce((s, w) => s + w.tss, 0),
    hardestRemaining,
  };
}
