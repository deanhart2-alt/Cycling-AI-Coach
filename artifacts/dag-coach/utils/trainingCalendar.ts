/**
 * Training Calendar & Historical Ride Storage engine.
 *
 * Pure TypeScript module — zero React/AsyncStorage imports so all calendar
 * generation, day classification, deduplicated load summaries, and safe
 * rescheduling rules are deterministic and unit-testable in isolation.
 */

import type {
  AdaptiveWorkout,
  BuildWorkoutFn,
  WorkoutType,
} from './adaptiveEngine';
import type { RideRecord } from './feedbackInterpreter';

// ── Extended ride record (100% backward compatible with RideRecord) ───────

export interface EnrichedRideRecord extends RideRecord {
  id?: string;
  title?: string;
  type?: WorkoutType;
  durationMins?: number;
  distanceKm?: number;
  avgPowerWatts?: number;
  avgHeartRate?: number;
  tss?: number;
  source?: 'planned' | 'manual';
  updatedAt?: number;
}

export type DayStatus = 'completed' | 'planned' | 'missed' | 'rest';

export interface CalendarCell {
  dateStr: string;
  dayNum: number;
  inCurrentMonth: boolean;
  isToday: boolean;
}

export interface PeriodSummary {
  startDate: string;
  endDate: string;
  completedCount: number;
  plannedRemainingCount: number;
  missedCount: number;
  totalDurationMins: number;
  totalDistanceKm: number;
  /** Deduplicated TSS — never double-counts a planned workout + its completed ride */
  totalTss: number;
  avgRpe: number | null;
  avgPowerWatts: number | null;
  avgHeartRate: number | null;
}

export interface CoachHistorySummary {
  last7Days: PeriodSummary;
  last30Days: PeriodSummary;
}

// ── Date helpers (timezone-safe YYYY-MM-DD math) ──────────────────────────

export function formatIsoDate(year: number, monthIndex0: number, day: number): string {
  const d = new Date(year, monthIndex0, day);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function parseIsoDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysIso(dateStr: string, deltaDays: number): string {
  const d = parseIsoDate(dateStr);
  d.setDate(d.getDate() + deltaDays);
  return formatIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
}

export function getWeekBoundsIso(dateStr: string): { startDate: string; endDate: string } {
  const d = parseIsoDate(dateStr);
  const dow = d.getDay(); // 0=Sun..6=Sat
  const offsetToMon = dow === 0 ? -6 : 1 - dow;
  const startDate = addDaysIso(dateStr, offsetToMon);
  const endDate = addDaysIso(startDate, 6);
  return { startDate, endDate };
}

export function getMonthBoundsIso(year: number, monthIndex0: number): { startDate: string; endDate: string } {
  const startDate = formatIsoDate(year, monthIndex0, 1);
  const lastDay = new Date(year, monthIndex0 + 1, 0).getDate();
  const endDate = formatIsoDate(year, monthIndex0, lastDay);
  return { startDate, endDate };
}

// ── Monthly calendar grid builder (Monday-first, 6 rows = 42 cells) ───────

export function buildMonthGrid(
  year: number,
  monthIndex0: number,
  todayStr: string,
): CalendarCell[] {
  const firstOfMonth = new Date(year, monthIndex0, 1);
  const firstDow = firstOfMonth.getDay(); // 0=Sun..6=Sat
  const leadingDays = firstDow === 0 ? 6 : firstDow - 1; // Monday-first offset

  const daysInMonth = new Date(year, monthIndex0 + 1, 0).getDate();
  const totalCells = leadingDays + daysInMonth <= 35 ? 35 : 42;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dayOffset = i - leadingDays + 1;
    const d = new Date(year, monthIndex0, dayOffset);
    const dateStr = formatIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
    cells.push({
      dateStr,
      dayNum: d.getDate(),
      inCurrentMonth: d.getMonth() === monthIndex0 && d.getFullYear() === year,
      isToday: dateStr === todayStr,
    });
  }
  return cells;
}

// ── Day status classification ─────────────────────────────────────────────

export function classifyDayStatus(input: {
  dateStr: string;
  todayStr: string;
  workout: AdaptiveWorkout | null;
  rides: EnrichedRideRecord[];
}): DayStatus {
  const { dateStr, todayStr, workout, rides } = input;

  // Any logged ride (planned or manual) marks the day completed
  if (rides.length > 0) return 'completed';

  const hasPlannedRide = workout !== null && workout.type !== 'rest';
  if (!hasPlannedRide) return 'rest';

  if (dateStr < todayStr) return 'missed';
  return 'planned';
}

// ── Deduplicated period summary (weekly / monthly / rolling) ──────────────

/**
 * Computes training summary statistics for [startDate, endDate] inclusive.
 *
 * Anti-double-counting rules:
 *  - Completed rides are deduplicated by unique ride key (id ?? `${workoutId}:${date}:${idx}`).
 *  - A planned workout that has a linked CompletedRide (ride.workoutId === workout.id)
 *    is NOT counted again as planned or missed; its TSS/duration comes strictly from
 *    the completed ride (falling back to the linked workout's TSS/duration only when
 *    the ride record itself didn't specify them).
 *  - Multiple distinct rides logged on the same day ARE all included in totals.
 */
export function computePeriodSummary(input: {
  startDate: string;
  endDate: string;
  workouts: AdaptiveWorkout[];
  completedRides: EnrichedRideRecord[];
  todayStr: string;
}): PeriodSummary {
  const { startDate, endDate, workouts, completedRides, todayStr } = input;

  const workoutById = new Map<string, AdaptiveWorkout>();
  for (const w of workouts) {
    workoutById.set(w.id, w);
  }

  // Filter rides in range & deduplicate by stable key
  const seenKeys = new Set<string>();
  const periodRides: EnrichedRideRecord[] = [];
  const completedWorkoutIds = new Set<string>();

  completedRides.forEach((r, idx) => {
    if (r.date < startDate || r.date > endDate) return;
    const key = r.id ?? `${r.workoutId}::${r.date}::${idx}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    periodRides.push(r);
    if (r.workoutId) completedWorkoutIds.add(r.workoutId);
  });

  // Count remaining planned & missed workouts in period (excluding any already completed)
  let plannedRemainingCount = 0;
  let missedCount = 0;
  for (const w of workouts) {
    if (w.date < startDate || w.date > endDate) continue;
    if (w.type === 'rest') continue;
    if (completedWorkoutIds.has(w.id)) continue;
    if (w.date < todayStr) missedCount += 1;
    else plannedRemainingCount += 1;
  }

  // Aggregate actual completed totals without double-counting
  let totalDurationMins = 0;
  let totalDistanceKm = 0;
  let totalTss = 0;
  let rpeSum = 0;
  let rpeCount = 0;
  let pwrSum = 0;
  let pwrCount = 0;
  let hrSum = 0;
  let hrCount = 0;

  for (const r of periodRides) {
    const linked = workoutById.get(r.workoutId);
    const dur = r.durationMins ?? linked?.durationMins ?? 0;
    const tss = r.tss ?? linked?.tss ?? estimateTssFromRide(dur, r.rpe);

    totalDurationMins += dur;
    totalTss += tss;
    if (typeof r.distanceKm === 'number' && r.distanceKm > 0) {
      totalDistanceKm += r.distanceKm;
    }
    if (typeof r.rpe === 'number' && r.rpe > 0) {
      rpeSum += r.rpe;
      rpeCount += 1;
    }
    if (typeof r.avgPowerWatts === 'number' && r.avgPowerWatts > 0) {
      pwrSum += r.avgPowerWatts;
      pwrCount += 1;
    }
    if (typeof r.avgHeartRate === 'number' && r.avgHeartRate > 0) {
      hrSum += r.avgHeartRate;
      hrCount += 1;
    }
  }

  return {
    startDate,
    endDate,
    completedCount: periodRides.length,
    plannedRemainingCount,
    missedCount,
    totalDurationMins: Math.round(totalDurationMins),
    totalDistanceKm: Math.round(totalDistanceKm * 10) / 10,
    totalTss: Math.round(totalTss),
    avgRpe: rpeCount > 0 ? Math.round((rpeSum / rpeCount) * 10) / 10 : null,
    avgPowerWatts: pwrCount > 0 ? Math.round(pwrSum / pwrCount) : null,
    avgHeartRate: hrCount > 0 ? Math.round(hrSum / hrCount) : null,
  };
}

/** Fallback TSS estimate for manual rides without explicit TSS (based on duration & RPE) */
export function estimateTssFromRide(durationMins: number, rpe?: number): number {
  if (!durationMins || durationMins <= 0) return 0;
  // Rough RPE-to-IF mapping: RPE 3→0.55, RPE 5→0.68, RPE 7→0.82, RPE 9→0.95
  const clampedRpe = Math.max(1, Math.min(10, rpe ?? 5));
  const estIf = 0.40 + clampedRpe * 0.06;
  return Math.round((durationMins / 60) * estIf * estIf * 100);
}

/**
 * Builds a deduplicated 7-day + 30-day historical summary for the AI Coach.
 */
export function buildCoachHistorySummary(input: {
  workouts: AdaptiveWorkout[];
  completedRides: EnrichedRideRecord[];
  todayStr: string;
}): CoachHistorySummary {
  const { workouts, completedRides, todayStr } = input;
  return {
    last7Days: computePeriodSummary({
      startDate: addDaysIso(todayStr, -6),
      endDate: todayStr,
      workouts,
      completedRides,
      todayStr,
    }),
    last30Days: computePeriodSummary({
      startDate: addDaysIso(todayStr, -29),
      endDate: todayStr,
      workouts,
      completedRides,
      todayStr,
    }),
  };
}

// ── Safe future workout rescheduler ───────────────────────────────────────

export interface RescheduleResult<T extends AdaptiveWorkout> {
  rescheduled: boolean;
  workouts: T[];
  error?: string;
}

/**
 * Reschedules an uncompleted future (or today) workout from `fromDate` to `toDate`.
 *
 * Guarantees:
 *  - Refuses to move a past workout (< todayStr) or a completed workout.
 *  - Refuses to overwrite a past date or a date with a completed workout.
 *  - If `toDate` already exists in `workouts`, cleanly swaps the two slots.
 *  - If `toDate` is beyond the current 2-week window, inserts the moved workout
 *    at `toDate` and turns `fromDate` into a rest day — keeping total TSS unchanged.
 *  - Completed rides and historical workouts are never modified.
 */
export function rescheduleFutureWorkout<T extends AdaptiveWorkout>(input: {
  workouts: T[];
  completedRides: EnrichedRideRecord[];
  fromDate: string;
  toDate: string;
  todayStr: string;
  ftp: number;
  goal: string;
  buildWorkout: BuildWorkoutFn<T>;
}): RescheduleResult<T> {
  const { workouts, completedRides, fromDate, toDate, todayStr, ftp, goal, buildWorkout } = input;

  if (fromDate === toDate) {
    return { rescheduled: false, workouts, error: 'Choose a different date.' };
  }
  if (fromDate < todayStr) {
    return { rescheduled: false, workouts, error: 'Past workouts cannot be rescheduled.' };
  }
  if (toDate < todayStr) {
    return { rescheduled: false, workouts, error: 'Cannot reschedule a workout to a past date.' };
  }

  const fromIdx = workouts.findIndex(w => w.date === fromDate);
  if (fromIdx === -1) {
    return { rescheduled: false, workouts, error: 'No workout found on that date.' };
  }

  const source = workouts[fromIdx];
  if (source.type === 'rest') {
    return { rescheduled: false, workouts, error: 'Rest days cannot be rescheduled.' };
  }

  const completedWorkoutIds = new Set(completedRides.map(r => r.workoutId));
  if (completedWorkoutIds.has(source.id)) {
    return { rescheduled: false, workouts, error: 'Completed workouts cannot be rescheduled.' };
  }

  const toIdx = workouts.findIndex(w => w.date === toDate);
  if (toIdx !== -1 && completedWorkoutIds.has(workouts[toIdx].id)) {
    return { rescheduled: false, workouts, error: 'Cannot swap with a completed workout.' };
  }

  const next = [...workouts];

  if (toIdx !== -1) {
    const dest = workouts[toIdx];
    next[fromIdx] = buildWorkout(fromDate, dest.type, ftp, dest.durationMins, goal);
    next[toIdx]   = buildWorkout(toDate, source.type, ftp, source.durationMins, goal);
  } else {
    next[fromIdx] = buildWorkout(fromDate, 'rest', ftp, 0, goal);
    next.push(buildWorkout(toDate, source.type, ftp, source.durationMins, goal));
    next.sort((a, b) => a.date.localeCompare(b.date));
  }

  return { rescheduled: true, workouts: next };
}
