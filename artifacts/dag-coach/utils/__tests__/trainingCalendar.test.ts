import {
  buildMonthGrid,
  classifyDayStatus,
  computePeriodSummary,
  rescheduleFutureWorkout,
  buildCoachHistorySummary,
  getMonthBoundsIso,
  getWeekBoundsIso,
  type EnrichedRideRecord,
} from '../trainingCalendar';
import {
  toCloudRideRow,
  fromCloudRideRow,
  mergeRideHistories,
} from '../../lib/cloudSync';
import type { AdaptiveWorkout, WorkoutType } from '../adaptiveEngine';

const TSS_PER_MIN: Record<WorkoutType, number> = {
  rest: 0,
  recovery: 0.42,
  endurance: 0.70,
  tempo: 1.15,
  threshold: 1.45,
  vo2max: 1.65,
};

function mkWorkout(
  date: string,
  type: WorkoutType,
  _ftp: number,
  durationMins: number,
  _goal: string,
): AdaptiveWorkout {
  const dur = type === 'rest' ? 0 : durationMins;
  return {
    id: `${date}-${type}`,
    date,
    title: `${type} workout`,
    type,
    durationMins: dur,
    tss: Math.round(dur * TSS_PER_MIN[type]),
  };
}

// ── 1. Monthly calendar grid & year/month navigation ──────────────────────

describe('buildMonthGrid', () => {
  it('builds a Monday-first grid for December 2026 and marks today accurately', () => {
    const cells = buildMonthGrid(2026, 11, '2026-12-18');
    expect(cells.length % 7).toBe(0);
    // Dec 1, 2026 is a Tuesday → leading Monday is Nov 30, 2026
    expect(cells[0].dateStr).toBe('2026-11-30');
    expect(cells[0].inCurrentMonth).toBe(false);
    expect(cells[1].dateStr).toBe('2026-12-01');
    expect(cells[1].inCurrentMonth).toBe(true);

    const todayCell = cells.find(c => c.dateStr === '2026-12-18');
    expect(todayCell?.isToday).toBe(true);
    expect(cells.filter(c => c.isToday)).toHaveLength(1);
  });

  it('handles leap year February 2028 (29 days) and non-leap February 2027 (28 days)', () => {
    const feb2028 = buildMonthGrid(2028, 1, '2026-12-18').filter(c => c.inCurrentMonth);
    const feb2027 = buildMonthGrid(2027, 1, '2026-12-18').filter(c => c.inCurrentMonth);
    expect(feb2028).toHaveLength(29);
    expect(feb2027).toHaveLength(28);
  });

  it('computes accurate week and month ISO bounds', () => {
    expect(getWeekBoundsIso('2026-12-18')).toEqual({
      startDate: '2026-12-14',
      endDate: '2026-12-20',
    });
    expect(getMonthBoundsIso(2027, 1)).toEqual({
      startDate: '2027-02-01',
      endDate: '2027-02-28',
    });
  });
});

// ── 2. Colour-coded day status classification ─────────────────────────────

describe('classifyDayStatus', () => {
  const todayStr = '2026-12-18';

  it('classifies a day with any logged ride as completed', () => {
    const status = classifyDayStatus({
      dateStr: '2026-12-16',
      todayStr,
      workout: mkWorkout('2026-12-16', 'threshold', 240, 60, 'fitness'),
      rides: [{ id: 'r1', workoutId: '2026-12-16-threshold', date: '2026-12-16', feeling: 'good', notes: '' }],
    });
    expect(status).toBe('completed');
  });

  it('classifies a past uncompleted non-rest workout as missed', () => {
    const status = classifyDayStatus({
      dateStr: '2026-12-15',
      todayStr,
      workout: mkWorkout('2026-12-15', 'endurance', 240, 60, 'fitness'),
      rides: [],
    });
    expect(status).toBe('missed');
  });

  it('classifies today or a future uncompleted non-rest workout as planned', () => {
    expect(
      classifyDayStatus({
        dateStr: '2026-12-18',
        todayStr,
        workout: mkWorkout('2026-12-18', 'vo2max', 240, 60, 'fitness'),
        rides: [],
      }),
    ).toBe('planned');
    expect(
      classifyDayStatus({
        dateStr: '2026-12-20',
        todayStr,
        workout: mkWorkout('2026-12-20', 'tempo', 240, 75, 'fitness'),
        rides: [],
      }),
    ).toBe('planned');
  });

  it('classifies rest days and empty days without rides as rest', () => {
    expect(
      classifyDayStatus({
        dateStr: '2026-12-17',
        todayStr,
        workout: mkWorkout('2026-12-17', 'rest', 240, 0, 'fitness'),
        rides: [],
      }),
    ).toBe('rest');
    expect(
      classifyDayStatus({
        dateStr: '2026-11-10',
        todayStr,
        workout: null,
        rides: [],
      }),
    ).toBe('rest');
  });
});

// ── 3. Summaries, multiple rides/day & no double-counting ─────────────────

describe('computePeriodSummary', () => {
  const todayStr = '2026-12-18';
  const workouts: AdaptiveWorkout[] = [
    mkWorkout('2026-12-14', 'endurance', 240, 60, 'fitness'), // TSS 42 — completed
    mkWorkout('2026-12-16', 'threshold', 240, 60, 'fitness'), // TSS 87 — missed
    mkWorkout('2026-12-18', 'vo2max',    240, 60, 'fitness'), // TSS 99 — planned remaining
  ];

  it('supports multiple rides on the same day and aggregates duration, distance, power, HR & RPE', () => {
    const rides: EnrichedRideRecord[] = [
      {
        id: 'ride-1',
        workoutId: '2026-12-14-endurance',
        date: '2026-12-14',
        durationMins: 60,
        distanceKm: 30,
        avgPowerWatts: 180,
        avgHeartRate: 138,
        tss: 42,
        rpe: 5,
        feeling: 'good',
        notes: 'Morning endurance',
        source: 'planned',
      },
      {
        id: 'ride-2',
        workoutId: 'manual-2026-12-14-commute',
        date: '2026-12-14',
        durationMins: 30,
        distanceKm: 12.5,
        avgPowerWatts: 140,
        avgHeartRate: 122,
        tss: 18,
        rpe: 3,
        feeling: 'as_expected',
        notes: 'Evening commute',
        source: 'manual',
      },
    ];

    const summary = computePeriodSummary({
      startDate: '2026-12-14',
      endDate: '2026-12-20',
      workouts,
      completedRides: rides,
      todayStr,
    });

    expect(summary.completedCount).toBe(2);
    expect(summary.missedCount).toBe(1);
    expect(summary.plannedRemainingCount).toBe(1);
    expect(summary.totalDurationMins).toBe(90);
    expect(summary.totalDistanceKm).toBe(42.5);
    // TSS is 42 + 18 = 60 — NOT 42 + 42 + 18 (planned workout not double-counted!)
    expect(summary.totalTss).toBe(60);
    expect(summary.avgRpe).toBe(4);
    expect(summary.avgPowerWatts).toBe(160);
    expect(summary.avgHeartRate).toBe(130);
  });

  it('deduplicates identical ride IDs so training load is never double-counted', () => {
    const ride: EnrichedRideRecord = {
      id: 'dup-id',
      workoutId: '2026-12-14-endurance',
      date: '2026-12-14',
      durationMins: 60,
      tss: 42,
      feeling: 'good',
      notes: '',
    };
    const summary = computePeriodSummary({
      startDate: '2026-12-14',
      endDate: '2026-12-20',
      workouts,
      completedRides: [ride, ride],
      todayStr,
    });
    expect(summary.completedCount).toBe(1);
    expect(summary.totalTss).toBe(42);
  });

  it('builds deduplicated 7-day and 30-day coach history summaries', () => {
    const rides: EnrichedRideRecord[] = [
      {
        id: 'old-1',
        workoutId: 'manual-1',
        date: '2026-11-25',
        durationMins: 90,
        distanceKm: 45,
        tss: 75,
        rpe: 6,
        feeling: 'good',
        notes: '',
        source: 'manual',
      },
      {
        id: 'recent-1',
        workoutId: '2026-12-14-endurance',
        date: '2026-12-14',
        durationMins: 60,
        distanceKm: 30,
        tss: 42,
        rpe: 5,
        feeling: 'good',
        notes: '',
        source: 'planned',
      },
    ];
    const hist = buildCoachHistorySummary({ workouts, completedRides: rides, todayStr });
    expect(hist.last7Days.completedCount).toBe(1);
    expect(hist.last7Days.totalTss).toBe(42);
    expect(hist.last30Days.completedCount).toBe(2);
    expect(hist.last30Days.totalTss).toBe(117);
  });
});

// ── 4. Safe future workout rescheduling ───────────────────────────────────

describe('rescheduleFutureWorkout', () => {
  const todayStr = '2026-12-18';

  it('swaps a future workout with another future date while preserving total TSS', () => {
    const workouts = [
      mkWorkout('2026-12-18', 'vo2max', 240, 60, 'fitness'),
      mkWorkout('2026-12-19', 'rest',   240, 0,  'fitness'),
    ];
    const totalBefore = workouts.reduce((s, w) => s + w.tss, 0);
    const res = rescheduleFutureWorkout({
      workouts,
      completedRides: [],
      fromDate: '2026-12-18',
      toDate: '2026-12-19',
      todayStr,
      ftp: 240,
      goal: 'fitness',
      buildWorkout: mkWorkout,
    });
    expect(res.rescheduled).toBe(true);
    expect(res.workouts.find(w => w.date === '2026-12-18')?.type).toBe('rest');
    expect(res.workouts.find(w => w.date === '2026-12-19')?.type).toBe('vo2max');
    expect(res.workouts.reduce((s, w) => s + w.tss, 0)).toBe(totalBefore);
  });

  it('inserts workout when rescheduling to a future date outside the current array', () => {
    const workouts = [mkWorkout('2026-12-18', 'threshold', 240, 60, 'fitness')];
    const res = rescheduleFutureWorkout({
      workouts,
      completedRides: [],
      fromDate: '2026-12-18',
      toDate: '2026-12-26',
      todayStr,
      ftp: 240,
      goal: 'fitness',
      buildWorkout: mkWorkout,
    });
    expect(res.rescheduled).toBe(true);
    expect(res.workouts.find(w => w.date === '2026-12-18')?.type).toBe('rest');
    expect(res.workouts.find(w => w.date === '2026-12-26')?.type).toBe('threshold');
  });

  it('refuses to reschedule completed workouts or past dates', () => {
    const workouts = [
      mkWorkout('2026-12-16', 'endurance', 240, 60, 'fitness'),
      mkWorkout('2026-12-18', 'vo2max',    240, 60, 'fitness'),
    ];
    const completed: EnrichedRideRecord[] = [
      { id: 'r1', workoutId: '2026-12-18-vo2max', date: '2026-12-18', feeling: 'good', notes: '' },
    ];

    expect(
      rescheduleFutureWorkout({
        workouts,
        completedRides: completed,
        fromDate: '2026-12-18',
        toDate: '2026-12-19',
        todayStr,
        ftp: 240,
        goal: 'fitness',
        buildWorkout: mkWorkout,
      }).rescheduled,
    ).toBe(false);

    expect(
      rescheduleFutureWorkout({
        workouts,
        completedRides: [],
        fromDate: '2026-12-16',
        toDate: '2026-12-19',
        todayStr,
        ftp: 240,
        goal: 'fitness',
        buildWorkout: mkWorkout,
      }).rescheduled,
    ).toBe(false);
  });
});

// ── 5. Supabase cloud sync serialization & non-destructive merge ──────────

describe('cloudSync', () => {
  it('round-trips a CompletedRide through Supabase row format', () => {
    const ride: EnrichedRideRecord = {
      id: 'manual-2026-12-10-1',
      workoutId: 'manual-2026-12-10-1',
      date: '2026-12-10',
      title: 'Club Ride',
      type: 'endurance',
      durationMins: 120,
      distanceKm: 62.4,
      avgPowerWatts: 192,
      avgHeartRate: 141,
      tss: 95,
      rpe: 7,
      structuredFeeling: 'good',
      feeling: 'good',
      notes: 'Hilly loop',
      source: 'manual',
      updatedAt: 1765353600000,
    };
    const row = toCloudRideRow('user-123', ride);
    const restored = fromCloudRideRow(row);
    expect(restored).toEqual(ride);
  });

  it('merges local and cloud ride histories without losing local-only rides or duplicating', () => {
    const local: EnrichedRideRecord[] = [
      { id: 'r1', workoutId: 'w1', date: '2026-12-10', feeling: 'good', notes: 'local newer', updatedAt: 2000 },
      { id: 'r2', workoutId: 'w2', date: '2026-12-11', feeling: 'hard', notes: 'local only',  updatedAt: 1500 },
    ];
    const cloud: EnrichedRideRecord[] = [
      { id: 'r1', workoutId: 'w1', date: '2026-12-10', feeling: 'good', notes: 'cloud older', updatedAt: 1000 },
      { id: 'r3', workoutId: 'w3', date: '2026-12-12', feeling: 'good', notes: 'cloud only',  updatedAt: 1200 },
    ];
    const merged = mergeRideHistories(local, cloud);
    expect(merged).toHaveLength(3);
    expect(merged.find(r => r.id === 'r1')?.notes).toBe('local newer');
    expect(merged.find(r => r.id === 'r2')?.notes).toBe('local only');
    expect(merged.find(r => r.id === 'r3')?.notes).toBe('cloud only');
  });
});
