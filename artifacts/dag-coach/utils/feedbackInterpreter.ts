/**
 * Pure utility functions for interpreting post-ride RPE and structured feeling data.
 *
 * No React imports — fully unit-testable in isolation.
 * All functions are backward-compatible: rides logged before this feature
 * was introduced will have undefined rpe / structuredFeeling, which is handled
 * gracefully throughout.
 */

// ── Types ─────────────────────────────────────────────────────────────────

export type StructuredFeeling =
  | 'excellent'
  | 'good'
  | 'as_expected'
  | 'hard'
  | 'exhausted'
  | 'pain';

/**
 * Minimal ride shape — structurally compatible with CompletedRide in AppContext.
 * Using a local interface avoids a circular import.
 */
export interface RideRecord {
  workoutId: string;
  date: string;
  feeling: string;
  notes: string;
  rpe?: number;
  structuredFeeling?: string;
}

// ── Feeling labels ────────────────────────────────────────────────────────

export const FEELING_LABELS: Record<StructuredFeeling, string> = {
  excellent:   'Excellent',
  good:        'Good',
  as_expected: 'As expected',
  hard:        'Hard',
  exhausted:   'Exhausted',
  pain:        'Pain or discomfort',
};

// ── RPE interpretation ────────────────────────────────────────────────────

export interface RPEResult {
  label:  string;
  advice: string;
}

/**
 * Returns a human-readable label and recovery advice for an RPE value (1–10).
 * Input is clamped to the 1–10 range; non-integer values are accepted.
 */
export function interpretRPE(rpe: number): RPEResult {
  if (rpe <= 2) return {
    label:  'Very easy',
    advice: 'Very light effort — perfect for active recovery.',
  };
  if (rpe <= 4) return {
    label:  'Easy to moderate',
    advice: 'Comfortable aerobic work. Your system was engaged but not stressed.',
  };
  if (rpe <= 6) return {
    label:  'Moderate',
    advice: 'Solid, sustainable effort. A lot of fitness is built right here.',
  };
  if (rpe <= 7) return {
    label:  'Moderately hard',
    advice: 'You worked well. Prioritise food, hydration, and sleep to recover.',
  };
  if (rpe <= 8) return {
    label:  'Hard',
    advice: 'High effort. Protein and carbs within 45 min, then protect your sleep.',
  };
  if (rpe <= 9) return {
    label:  'Very hard',
    advice: 'Maximum training stimulus. Full recovery before the next hard session.',
  };
  return {
    label:  'Maximal effort',
    advice: 'All-out effort. Take tomorrow easy regardless of the plan — your body needs it.',
  };
}

// ── Feeling interpretation ────────────────────────────────────────────────

/**
 * Returns a contextual coaching string for a structured feeling × workout type pair.
 * Returns a safe advisory (no diagnosis) if feeling is 'pain'.
 */
export function interpretStructuredFeeling(
  feeling: string,
  workoutType: string,
): string {
  switch (feeling as StructuredFeeling) {
    case 'excellent':
      if (workoutType === 'threshold' || workoutType === 'vo2max') {
        return 'Feeling excellent on a hard session is a clear fitness signal. Your body is adapting. 🔥';
      }
      if (workoutType === 'endurance' || workoutType === 'recovery') {
        return 'Exactly the sensation we want here — fresh and in control. The aerobic base is building.';
      }
      return 'Great execution. That feeling of control is exactly what consistent training produces.';

    case 'good':
      if (workoutType === 'threshold' || workoutType === 'vo2max') {
        return 'Feeling good on a hard session means you hit the effort level well. Solid work.';
      }
      return 'Great session. Consistency like this is how fitness compounds over months.';

    case 'as_expected':
      return 'You read the session accurately and delivered what it asked. Reliable training like this drives long-term progress.';

    case 'hard':
      if (workoutType === 'threshold' || workoutType === 'vo2max') {
        return "That's exactly how it should feel. Threshold and VO2max sessions are meant to be hard — the discomfort is the adaptation signal. Well done for pushing through.";
      }
      if (workoutType === 'tempo') {
        return "Tempo can be deceptively tough mid-block. Check sleep and nutrition tonight — both are recovery levers you can pull right now.";
      }
      if (workoutType === 'endurance') {
        return "An endurance session feeling genuinely hard is a signal — possibly accumulated fatigue or under-fuelling. Eat well tonight and protect your sleep.";
      }
      return "Noted. Fuel up and rest — your body is working hard.";

    case 'exhausted':
      if (workoutType === 'recovery' || workoutType === 'endurance') {
        return "Feeling exhausted after a recovery or endurance ride deserves attention — this often signals accumulated fatigue. Consider scaling back intensity for the next 48 hours.";
      }
      return "Genuine exhaustion after a hard session means you dug deep. Full recovery protocol tonight: food, hydration, sleep. If it's still there tomorrow morning, we dial back.";

    case 'pain':
      return "⚠️ Stop any intense training until you understand what's causing the discomfort. If symptoms persist or worsen, please consult a sports physiotherapist or your doctor — don't push through unexplained pain.";

    default:
      return 'Thanks for logging the ride. Every session counts.';
  }
}

// ── Fatigue pattern detection ─────────────────────────────────────────────

export interface FatiguePattern {
  fatigued: boolean;
  reason:   string;
}

/**
 * Scans a set of completed rides (typically the current week) for fatigue patterns.
 *
 * Triggers on:
 *  - Any ride with feeling === 'pain'
 *  - ≥2 rides with feeling === 'exhausted'
 *  - ≥3 rides with RPE ≥ 8
 *  - Average RPE ≥ 8 across ≥2 rides with RPE data
 *
 * Rides without rpe / structuredFeeling (pre-feature) are skipped gracefully.
 */
export function detectFatiguePattern(rides: RideRecord[]): FatiguePattern {
  if (rides.length === 0) {
    return { fatigued: false, reason: '' };
  }

  // Pain this week → always flag immediately
  const hasPain = rides.some(r => r.structuredFeeling === 'pain');
  if (hasPain) {
    return {
      fatigued: true,
      reason:   'You reported pain or discomfort during a ride this week.',
    };
  }

  // ≥2 exhausted sessions this week
  const exhaustedCount = rides.filter(r => r.structuredFeeling === 'exhausted').length;
  if (exhaustedCount >= 2) {
    return {
      fatigued: true,
      reason:   `You've logged ${exhaustedCount} exhausted sessions this week — your body is asking for more recovery.`,
    };
  }

  // Work only with rides that have RPE data (backward compatible)
  const ratedRides = rides.filter(
    (r): r is RideRecord & { rpe: number } => r.rpe !== undefined,
  );

  // ≥3 rides with RPE ≥ 8
  const highRpeCount = ratedRides.filter(r => r.rpe >= 8).length;
  if (highRpeCount >= 3) {
    return {
      fatigued: true,
      reason:   `${highRpeCount} sessions this week have pushed into RPE 8+ territory — cumulative fatigue may be building.`,
    };
  }

  // Average RPE ≥ 8 across ≥2 rated rides
  if (ratedRides.length >= 2) {
    const avg = ratedRides.reduce((s, r) => s + r.rpe, 0) / ratedRides.length;
    if (avg >= 8) {
      return {
        fatigued: true,
        reason:   `Your average RPE this week is ${avg.toFixed(1)} — consistently high effort may be outpacing recovery.`,
      };
    }
  }

  return { fatigued: false, reason: '' };
}

// ── Week-level helpers ─────────────────────────────────────────────────────

/**
 * Filters completed rides to those that belong to the current week's workouts.
 * Pass `weekWorkoutIds` as an array of workout IDs (from weekWorkouts.map(w => w.id)).
 */
export function getWeekRides(
  completedRides: RideRecord[],
  weekWorkoutIds: string[],
): RideRecord[] {
  const idSet = new Set(weekWorkoutIds);
  return completedRides.filter(r => idSet.has(r.workoutId));
}

export interface WeekRideSummary {
  /** Average RPE across rides that have RPE data; null when none exist */
  avgRpe:           number | null;
  /** Number of rides with RPE data */
  ratedCount:       number;
  fatiguePattern:   FatiguePattern;
  /** The most frequently logged structured feeling this week; null when none */
  dominantFeeling:  string | null;
}

/**
 * Summarises the week's completed ride data for coaching context.
 * All fields are backward-compatible: rides without rpe/structuredFeeling are skipped.
 */
export function weekRideSummary(weekRides: RideRecord[]): WeekRideSummary {
  // Average RPE
  const ratedRides = weekRides.filter(
    (r): r is RideRecord & { rpe: number } => r.rpe !== undefined,
  );
  const avgRpe = ratedRides.length > 0
    ? ratedRides.reduce((s, r) => s + r.rpe, 0) / ratedRides.length
    : null;

  // Fatigue pattern (delegates to existing function)
  const fatiguePattern = detectFatiguePattern(weekRides);

  // Modal structured feeling
  const counts: Record<string, number> = {};
  for (const r of weekRides) {
    if (r.structuredFeeling) {
      counts[r.structuredFeeling] = (counts[r.structuredFeeling] ?? 0) + 1;
    }
  }
  const dominantFeeling = Object.keys(counts).length > 0
    ? Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
    : null;

  return { avgRpe, ratedCount: ratedRides.length, fatiguePattern, dominantFeeling };
}
