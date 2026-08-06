import { computeWeekStats, nextPlannedSession } from '../analysis';
import { buildMockWorkout, buildCompletedRide } from './fixtures';
import type { Workout } from '../../types/training';

// ── nextPlannedSession ────────────────────────────────────────────────────────

describe('nextPlannedSession', () => {
  const week: Workout[] = [
    buildMockWorkout({ id: 'a', date: '2026-08-04', type: 'endurance' }),
    buildMockWorkout({ id: 'b', date: '2026-08-06', type: 'threshold' }),
    buildMockWorkout({ id: 'c', date: '2026-08-08', type: 'recovery' }),
    buildMockWorkout({ id: 'd', date: '2026-08-09', type: 'rest' }),
  ];

  test('returns the first non-rest session after today', () => {
    const result = nextPlannedSession(week, '2026-08-06');
    expect(result?.id).toBe('c');
  });

  test('skips rest sessions', () => {
    const result = nextPlannedSession(week, '2026-08-08');
    expect(result).toBeNull(); // only 'd' (rest) remains
  });

  test('returns null when no future sessions exist', () => {
    expect(nextPlannedSession(week, '2026-08-09')).toBeNull();
  });

  test('returns null for empty week', () => {
    expect(nextPlannedSession([], '2026-08-06')).toBeNull();
  });
});

// ── computeWeekStats ─────────────────────────────────────────────────────────

describe('computeWeekStats', () => {
  const week: Workout[] = [
    buildMockWorkout({ id: 'w1', type: 'endurance',  tss: 60, date: '2026-08-04' }),
    buildMockWorkout({ id: 'w2', type: 'threshold',  tss: 80, date: '2026-08-06' }),
    buildMockWorkout({ id: 'w3', type: 'recovery',   tss: 20, date: '2026-08-07' }),
    buildMockWorkout({ id: 'w4', type: 'rest',       tss: 0,  date: '2026-08-08' }),
  ];

  test('totalSessions excludes rest days', () => {
    const stats = computeWeekStats(week, []);
    expect(stats.totalSessions).toBe(3);
  });

  test('totalTSS sums non-rest sessions', () => {
    const stats = computeWeekStats(week, []);
    expect(stats.totalTSS).toBe(160);
  });

  test('completedCount is 0 with no completed rides', () => {
    const stats = computeWeekStats(week, []);
    expect(stats.completedCount).toBe(0);
    expect(stats.earnedTSS).toBe(0);
  });

  test('completedCount reflects completed rides by workoutId', () => {
    const rides = [buildCompletedRide('w1'), buildCompletedRide('w3')];
    const stats = computeWeekStats(week, rides);
    expect(stats.completedCount).toBe(2);
    expect(stats.earnedTSS).toBe(80); // 60 + 20
    expect(stats.remainingCount).toBe(1); // w2 remains
  });

  test('hardestRemaining picks threshold over endurance over recovery', () => {
    const stats = computeWeekStats(week, []);
    expect(stats.hardestRemaining?.id).toBe('w2'); // threshold is highest priority
  });

  test('hardestRemaining is null when all sessions completed', () => {
    const rides = [
      buildCompletedRide('w1'),
      buildCompletedRide('w2'),
      buildCompletedRide('w3'),
    ];
    const stats = computeWeekStats(week, rides);
    expect(stats.hardestRemaining).toBeNull();
    expect(stats.remainingCount).toBe(0);
  });

  test('handles empty week gracefully', () => {
    const stats = computeWeekStats([], []);
    expect(stats.totalSessions).toBe(0);
    expect(stats.hardestRemaining).toBeNull();
  });
});
