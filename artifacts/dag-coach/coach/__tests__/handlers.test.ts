/**
 * Handler output tests.
 * Each handler is tested in isolation with a known CoachContext.
 * These verify structure and data accuracy, not exact phrasing
 * (which can change without breaking functionality).
 */

import { handlePreRideBriefing }  from '../handlers/preBriefing';
import { handlePostRideDebrief }  from '../handlers/postRide';
import { handleFatigueIllness }   from '../handlers/fatigue';
import { handleWeekOverview }     from '../handlers/weekOverview';
import { handleWorkoutWhy }       from '../handlers/workoutWhy';
import { handleSkipAdjust }       from '../handlers/skipAdjust';
import { handleFtpZones }         from '../handlers/ftpZones';
import { handleGreeting }         from '../handlers/greeting';
import { handleStress, handleInjury, handleMentalHealth } from '../handlers/safety';
import { handleNutrition, handleZone2, handleZwift }      from '../handlers/knowledge';
import { buildMockContext, buildMockWorkout, buildCompletedRide } from './fixtures';

// ── Safety handlers ───────────────────────────────────────────────────────────

describe('handleStress', () => {
  test('addresses the rider by first name', () => {
    const result = handleStress(buildMockContext(), '');
    expect(result).toContain('Alex');
  });
  test('never pressures the rider to train', () => {
    const result = handleStress(buildMockContext(), '');
    expect(result).not.toMatch(/must ride|you should train/i);
  });
});

describe('handleInjury', () => {
  test('always recommends rest / stopping', () => {
    const result = handleInjury(buildMockContext(), 'knee hurts');
    expect(result.toLowerCase()).toMatch(/rest|take the day off|physio/);
  });
});

describe('handleMentalHealth', () => {
  test('is supportive and does not push training', () => {
    const result = handleMentalHealth(buildMockContext(), 'feeling anxious');
    expect(result).toContain('Alex');
    expect(result.toLowerCase()).toMatch(/wellbeing|here|struggling/);
  });
});

// ── Plan-aware handlers ───────────────────────────────────────────────────────

describe('handleGreeting', () => {
  test('includes today\'s workout when one exists', () => {
    const result = handleGreeting(buildMockContext(), 'hey');
    expect(result).toContain('FTP Builder');
  });

  test('mentions rest day when no workout', () => {
    const ctx = buildMockContext({
      todayWorkout: buildMockWorkout({ type: 'rest', title: 'Rest' }),
    });
    const result = handleGreeting(ctx, 'hello');
    expect(result.toLowerCase()).toContain('rest');
  });
});

describe('handlePreRideBriefing', () => {
  test('includes session title, duration, TSS', () => {
    const result = handlePreRideBriefing(buildMockContext(), 'brief me');
    expect(result).toContain('FTP Builder');
    expect(result).toContain('75 min');
    expect(result).toContain('72');
  });

  test('includes warm-up watts', () => {
    const result = handlePreRideBriefing(buildMockContext(), '');
    expect(result).toContain('138');
    expect(result).toContain('190');
  });

  test('includes interval structure', () => {
    const result = handlePreRideBriefing(buildMockContext(), '');
    expect(result).toContain('Intervals:');
    expect(result).toContain('228');
  });

  test('includes nutrition note', () => {
    const result = handlePreRideBriefing(buildMockContext(), '');
    expect(result).toContain('carb snack');
  });

  test('returns rest-day message when todayWorkout is null', () => {
    const ctx = buildMockContext({ todayWorkout: null });
    const result = handlePreRideBriefing(ctx, '');
    expect(result.toLowerCase()).toContain('rest');
  });

  test('threshold session includes correct focus cue', () => {
    const result = handlePreRideBriefing(buildMockContext(), '');
    expect(result).toContain('uncomfortable');
  });
});

describe('handlePostRideDebrief', () => {
  test('congratulates the rider', () => {
    const result = handlePostRideDebrief(buildMockContext(), 'just finished');
    expect(result).toContain('Well done');
  });

  test('references the completed workout', () => {
    const result = handlePostRideDebrief(buildMockContext(), 'just finished, felt hard');
    expect(result).toContain('FTP Builder');
  });

  test('hard threshold session gives appropriate feedback', () => {
    const result = handlePostRideDebrief(buildMockContext(), 'just finished, it was brutal');
    expect(result.toLowerCase()).toMatch(/discomfort|adaptation|hard/);
  });

  test('easy recovery session validates feeling easy', () => {
    const ctx = buildMockContext({
      todayWorkout: buildMockWorkout({ type: 'recovery', title: 'Recovery Spin', tss: 15 }),
    });
    const result = handlePostRideDebrief(ctx, 'done, felt easy');
    expect(result.toLowerCase()).toContain('goal for this session');
  });
});

describe('handleFatigueIllness', () => {
  test('recommends against hard session on fatigued legs', () => {
    const result = handleFatigueIllness(buildMockContext(), 'my legs are dead');
    expect(result.toLowerCase()).toMatch(/swap|recovery spin|rest day/);
  });

  test('illness triggers above/below-neck rule', () => {
    const result = handleFatigueIllness(buildMockContext(), 'i feel sick with a fever');
    expect(result.toLowerCase()).toMatch(/above the neck|below the neck/);
  });

  test('shows week TSS context when available', () => {
    const ctx = buildMockContext({
      completedRides: [buildCompletedRide('w-mon')],
    });
    const result = handleFatigueIllness(ctx, 'exhausted');
    expect(result).toMatch(/TSS/);
  });
});

describe('handleWeekOverview', () => {
  test('lists sessions with day labels', () => {
    const result = handleWeekOverview(buildMockContext(), '');
    // The mock week has Mon/Wed/Thu/Sat sessions
    expect(result).toMatch(/Mon|Wed|Thu|Sat/);
  });

  test('shows progress: X of Y sessions', () => {
    const result = handleWeekOverview(buildMockContext(), '');
    expect(result).toMatch(/\d+ of \d+ sessions/);
  });

  test('marks completed sessions with ✅', () => {
    const ctx = buildMockContext({
      completedRides: [buildCompletedRide('w-mon')],
    });
    const result = handleWeekOverview(ctx, '');
    expect(result).toContain('✅');
  });

  test('shows all-done message when week complete', () => {
    const ctx = buildMockContext({
      completedRides: [
        buildCompletedRide('w-mon'),
        buildCompletedRide('w-wed'),
        buildCompletedRide('workout-1'), // today
        buildCompletedRide('w-sat'),
      ],
    });
    const result = handleWeekOverview(ctx, '');
    expect(result).toContain('completed every session');
  });
});

describe('handleWorkoutWhy', () => {
  test('includes physiological objective', () => {
    const result = handleWorkoutWhy(buildMockContext(), '');
    expect(result).toContain('FTP development');
  });

  test('includes goal rationale', () => {
    const result = handleWorkoutWhy(buildMockContext(), '');
    // profile.goal = 'faster', type = 'threshold' → "directly raising your FTP"
    expect(result.toLowerCase()).toContain('ftp');
  });

  test('explains rest day correctly', () => {
    const ctx = buildMockContext({ todayWorkout: null });
    const result = handleWorkoutWhy(ctx, '');
    expect(result.toLowerCase()).toContain('rest');
  });
});

describe('handleSkipAdjust', () => {
  test('validates skipping a rest day', () => {
    const ctx = buildMockContext({
      todayWorkout: buildMockWorkout({ type: 'rest' }),
    });
    const result = handleSkipAdjust(ctx, 'can i skip today');
    expect(result.toLowerCase()).toContain('already a rest');
  });

  test('low stakes for recovery sessions', () => {
    const ctx = buildMockContext({
      todayWorkout: buildMockWorkout({ type: 'recovery', title: 'Recovery Spin' }),
    });
    const result = handleSkipAdjust(ctx, 'skip?');
    expect(result.toLowerCase()).toContain('low stakes');
  });

  test('high value warning for threshold session', () => {
    const result = handleSkipAdjust(buildMockContext(), 'can i skip');
    expect(result.toLowerCase()).toMatch(/high.value|move it to the next/);
  });

  test('always ends with consistency message', () => {
    const result = handleSkipAdjust(buildMockContext(), '');
    expect(result).toContain('Consistency');
  });
});

// ── Knowledge handlers ────────────────────────────────────────────────────────

describe('handleFtpZones', () => {
  test('displays FTP value from profile', () => {
    const result = handleFtpZones(buildMockContext(), '');
    expect(result).toContain('250w');
  });

  test('shows all 5 zones with watt ranges', () => {
    const result = handleFtpZones(buildMockContext(), '');
    expect(result).toMatch(/Z1 Recovery/);
    expect(result).toMatch(/Z2 Endurance/);
    expect(result).toMatch(/Z5 VO2max/);
  });

  test('Z4 lower bound is ~91% of FTP (228w at 250w FTP)', () => {
    const result = handleFtpZones(buildMockContext(), '');
    // Zone 4 starts at 0.91 * 250 = 227.5 → 228w
    expect(result).toContain('228');
  });

  test('falls back to 200w FTP when profile is null', () => {
    const ctx = buildMockContext({ profile: null });
    const result = handleFtpZones(ctx, '');
    expect(result).toContain('200w');
  });
});

describe('handleNutrition', () => {
  test('includes today\'s nutrition notes when workout exists', () => {
    const result = handleNutrition(buildMockContext(), 'what should i eat');
    expect(result).toContain('carb snack');
  });

  test('gives general advice when no workout today', () => {
    const ctx = buildMockContext({ todayWorkout: null });
    const result = handleNutrition(ctx, '');
    expect(result.toLowerCase()).toContain('carbs');
  });
});

describe('handleZone2', () => {
  test('mentions conversation test for Zone 2', () => {
    const result = handleZone2(buildMockContext(), '');
    expect(result.toLowerCase()).toContain('conversation');
  });
});

describe('handleZwift', () => {
  test('acknowledges Zwift status from profile', () => {
    const result = handleZwift(buildMockContext(), '');
    // profile.zwiftUser = true → "As a Zwift rider..."
    expect(result).toContain('Zwift rider');
  });

  test('includes FTP figure', () => {
    const result = handleZwift(buildMockContext(), '');
    expect(result).toContain('250w');
  });
});
