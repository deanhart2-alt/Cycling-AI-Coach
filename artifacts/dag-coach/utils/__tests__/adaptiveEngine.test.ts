import {
  parseStoredCheckin,
  evaluateReadiness,
  generateAdaptiveProposal,
  generatePostRideProposal,
  detectCoachProposalFromMessage,
  applyProposedChange,
  stepDownIntensity,
  type AdaptiveWorkout,
  type AdaptiveProfile,
  type DailyCheckin,
  type WorkoutType,
} from '../adaptiveEngine';
import type { RideRecord } from '../feedbackInterpreter';

// ── Test fixtures ─────────────────────────────────────────────────────────

const BASE_PROFILE: AdaptiveProfile = {
  ftp: '240',
  goal: 'fitness',
  daysAvailable: ['Mon', 'Wed', 'Fri', 'Sun'],
  cycleAwareCoaching: false,
};

const TSS_PER_MIN: Record<WorkoutType, number> = {
  rest: 0,
  recovery: 0.42,
  endurance: 0.70,
  tempo: 1.15,
  threshold: 1.45,
  vo2max: 1.65,
};

function mockBuildWorkout(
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
    title: `${type} session`,
    type,
    durationMins: dur,
    tss: Math.round(dur * TSS_PER_MIN[type]),
  };
}

function makeWeek(): AdaptiveWorkout[] {
  return [
    mockBuildWorkout('2026-12-14', 'endurance', 240, 60, 'fitness'),
    mockBuildWorkout('2026-12-15', 'rest',      240, 0,  'fitness'),
    mockBuildWorkout('2026-12-16', 'threshold', 240, 60, 'fitness'),
    mockBuildWorkout('2026-12-17', 'rest',      240, 0,  'fitness'),
    mockBuildWorkout('2026-12-18', 'vo2max',    240, 60, 'fitness'), // today
    mockBuildWorkout('2026-12-19', 'rest',      240, 0,  'fitness'),
    mockBuildWorkout('2026-12-20', 'tempo',     240, 75, 'fitness'),
  ];
}

// ── 1. Storage backward compatibility ─────────────────────────────────────

describe('parseStoredCheckin', () => {
  it('parses legacy plain-string check-in values', () => {
    expect(parseStoredCheckin('tired', '2026-12-18')).toEqual({
      date: '2026-12-18',
      energy: 'tired',
    });
  });

  it('parses structured JSON DailyCheckin objects', () => {
    const raw = JSON.stringify({
      date: '2026-12-18',
      energy: 'good',
      sleep: 'poor',
      fatigue: 'moderate',
      stress: 'high',
      availableMins: 45,
      healthFlag: 'none',
      cycleSymptoms: ['Cramps'],
    });
    const parsed = parseStoredCheckin(raw, '2026-12-18');
    expect(parsed?.energy).toBe('good');
    expect(parsed?.sleep).toBe('poor');
    expect(parsed?.availableMins).toBe(45);
    expect(parsed?.cycleSymptoms).toEqual(['Cramps']);
  });

  it('returns null for null or corrupt values without throwing', () => {
    expect(parseStoredCheckin(null, '2026-12-18')).toBeNull();
    expect(parseStoredCheckin('{bad json', '2026-12-18')).toBeNull();
    expect(parseStoredCheckin('unknown_key', '2026-12-18')).toBeNull();
  });
});

// ── 2. Readiness evaluation & safeguards ──────────────────────────────────

describe('evaluateReadiness', () => {
  it('returns ready when rider feels great with good sleep and low stress', () => {
    const checkin: DailyCheckin = {
      date: '2026-12-18',
      energy: 'great',
      sleep: 'good',
      fatigue: 'low',
      stress: 'low',
      healthFlag: 'none',
    };
    const res = evaluateReadiness(checkin, [], BASE_PROFILE);
    expect(res.status).toBe('ready');
    expect(res.score).toBeGreaterThanOrEqual(90);
  });

  it('enforces rest_required safeguard for fever or systemic illness', () => {
    const checkin: DailyCheckin = {
      date: '2026-12-18',
      energy: 'good',
      healthFlag: 'fever_or_sick',
    };
    const res = evaluateReadiness(checkin, [], BASE_PROFILE);
    expect(res.status).toBe('rest_required');
    expect(res.safetyNotice).toMatch(/rest/i);
    expect(res.safetyNotice).toMatch(/medical professional/i);
  });

  it('enforces rest_required safeguard for pain or injury', () => {
    const checkin: DailyCheckin = {
      date: '2026-12-18',
      energy: 'good',
      healthFlag: 'pain_or_injury',
    };
    const res = evaluateReadiness(checkin, [], BASE_PROFILE);
    expect(res.status).toBe('rest_required');
    expect(res.safetyNotice).toMatch(/physiotherapist|doctor/i);
  });

  it('enforces rest_required safeguard when recent ride logged pain', () => {
    const rides: RideRecord[] = [
      { workoutId: '2026-12-16-threshold', date: '2026-12-16', feeling: 'pain', notes: '', rpe: 7, structuredFeeling: 'pain' },
    ];
    const res = evaluateReadiness({ date: '2026-12-18', energy: 'good' }, rides, BASE_PROFILE);
    expect(res.status).toBe('rest_required');
    expect(res.safetyNotice).toBeTruthy();
  });

  it('enforces recover safeguard for mild illness', () => {
    const res = evaluateReadiness(
      { date: '2026-12-18', energy: 'good', healthFlag: 'mild_illness' },
      [],
      BASE_PROFILE,
    );
    expect(res.status).toBe('recover');
    expect(res.safetyNotice).toMatch(/Zone 1|rest/i);
  });

  it('combines poor sleep, high fatigue and high stress into recover status', () => {
    const res = evaluateReadiness(
      {
        date: '2026-12-18',
        energy: 'tired',
        sleep: 'poor',
        fatigue: 'high',
        stress: 'high',
      },
      [],
      BASE_PROFILE,
    );
    expect(res.status).toBe('recover');
    expect(res.reasons.length).toBeGreaterThanOrEqual(3);
  });

  // ── Menstrual cycle symptom-led tests ───────────────────────────────────

  it('does NOT downgrade readiness based solely on menstrual cycle phase when no symptoms are reported', () => {
    const cycleProfile: AdaptiveProfile = {
      ...BASE_PROFILE,
      cycleAwareCoaching: true,
      cyclePhase: 'Menstrual (period)',
      cycleSymptoms: [],
    };
    const checkin: DailyCheckin = {
      date: '2026-12-18',
      energy: 'great',
      sleep: 'good',
      fatigue: 'low',
      stress: 'low',
      cycleSymptoms: [],
    };
    const res = evaluateReadiness(checkin, [], cycleProfile);
    expect(res.status).toBe('ready');
    expect(res.score).toBe(100);
  });

  it('does NOT downgrade readiness in luteal phase alone when symptoms are "None"', () => {
    const cycleProfile: AdaptiveProfile = {
      ...BASE_PROFILE,
      cycleAwareCoaching: true,
      cyclePhase: 'Luteal (pre-period)',
      cycleSymptoms: ['None'],
    };
    const res = evaluateReadiness({ date: '2026-12-18', energy: 'good', sleep: 'good' }, [], cycleProfile);
    expect(res.status).toBe('ready');
  });

  it('adapts readiness when active high-impact cycle symptoms are reported', () => {
    const cycleProfile: AdaptiveProfile = {
      ...BASE_PROFILE,
      cycleAwareCoaching: true,
      cyclePhase: 'Menstrual (period)',
    };
    const checkin: DailyCheckin = {
      date: '2026-12-18',
      energy: 'tired',
      cycleSymptoms: ['Cramps', 'Fatigue'],
    };
    const res = evaluateReadiness(checkin, [], cycleProfile);
    expect(res.status).toBe('recover');
    expect(res.reasons.some(r => r.includes('Cramps'))).toBe(true);
  });

  it('ignores cycle symptoms when cycleAwareCoaching is disabled', () => {
    const res = evaluateReadiness(
      { date: '2026-12-18', energy: 'great', cycleSymptoms: ['Cramps', 'Migraine'] },
      [],
      { ...BASE_PROFILE, cycleAwareCoaching: false },
    );
    expect(res.status).toBe('ready');
  });
});

// ── 3. Adaptive daily proposal generation ─────────────────────────────────

describe('generateAdaptiveProposal', () => {
  const today = '2026-12-18';

  it('proposes a rest day when fever/illness safeguard triggers', () => {
    const week = makeWeek();
    const proposal = generateAdaptiveProposal({
      today,
      todayWorkout: week[4], // 60m vo2max
      weekWorkouts: week,
      completedRides: [],
      checkin: { date: today, energy: 'tired', healthFlag: 'fever_or_sick' },
      profile: BASE_PROFILE,
    });
    expect(proposal?.action).toBe('replace_with_rest');
    expect(proposal?.status).toBe('pending');
    expect(proposal?.safetyNotice).toBeTruthy();
  });

  it('proposes shortening when rider has less time available than planned', () => {
    const week = makeWeek();
    const proposal = generateAdaptiveProposal({
      today,
      todayWorkout: week[4], // 60m vo2max
      weekWorkouts: week,
      completedRides: [],
      checkin: { date: today, energy: 'good', availableMins: 45 },
      profile: BASE_PROFILE,
    });
    expect(proposal?.action).toBe('shorten');
    expect(proposal?.newDurationMins).toBe(45);
    expect(proposal?.status).toBe('pending');
  });

  it('proposes switching to recovery when available time is very short (<= 25 min)', () => {
    const week = makeWeek();
    const proposal = generateAdaptiveProposal({
      today,
      todayWorkout: week[4],
      weekWorkouts: week,
      completedRides: [],
      checkin: { date: today, energy: 'good', availableMins: 25 },
      profile: BASE_PROFILE,
    });
    expect(proposal?.action).toBe('replace_with_recovery');
    expect(proposal?.newType).toBe('recovery');
  });

  it('proposes reducing intensity on a hard session when readiness is caution', () => {
    const week = makeWeek();
    const proposal = generateAdaptiveProposal({
      today,
      todayWorkout: week[4], // vo2max
      weekWorkouts: week,
      completedRides: [],
      checkin: { date: today, energy: 'tired', sleep: 'poor' },
      profile: BASE_PROFILE,
    });
    expect(proposal?.action).toBe('reduce_intensity');
    expect(proposal?.newType).toBe('tempo');
  });

  it('never proposes changes to an already-completed workout', () => {
    const week = makeWeek();
    const completed: RideRecord[] = [
      { workoutId: week[4].id, date: today, feeling: 'good', notes: '', rpe: 7, structuredFeeling: 'good' },
    ];
    const proposal = generateAdaptiveProposal({
      today,
      todayWorkout: week[4],
      weekWorkouts: week,
      completedRides: completed,
      checkin: { date: today, energy: 'not_feeling', healthFlag: 'fever_or_sick' },
      profile: BASE_PROFILE,
    });
    expect(proposal).toBeNull();
  });
});

// ── 4. Post-ride future training adjustments ──────────────────────────────

describe('generatePostRideProposal', () => {
  it('proposes switching the next ride to rest when pain is reported', () => {
    const week = makeWeek();
    const painRide: RideRecord = {
      workoutId: week[4].id,
      date: '2026-12-18',
      feeling: 'pain',
      notes: 'left knee twinge',
      rpe: 6,
      structuredFeeling: 'pain',
    };
    const proposal = generatePostRideProposal({
      today: '2026-12-18',
      completedRide: painRide,
      upcomingWorkouts: week,
      completedRides: [painRide],
      profile: BASE_PROFILE,
    });
    expect(proposal?.action).toBe('replace_with_rest');
    expect(proposal?.targetDate).toBe('2026-12-20');
    expect(proposal?.safetyNotice).toBeTruthy();
  });

  it('proposes easing the next upcoming hard session after an exhausted or RPE >= 9 ride', () => {
    const week = makeWeek();
    const heavyRide: RideRecord = {
      workoutId: week[4].id,
      date: '2026-12-18',
      feeling: 'exhausted',
      notes: '',
      rpe: 9,
      structuredFeeling: 'exhausted',
    };
    const proposal = generatePostRideProposal({
      today: '2026-12-18',
      completedRide: heavyRide,
      upcomingWorkouts: week,
      completedRides: [heavyRide],
      profile: BASE_PROFILE,
    });
    expect(proposal).not.toBeNull();
    expect(proposal?.targetDate).toBe('2026-12-20');
    expect(['replace_with_recovery', 'reduce_intensity']).toContain(proposal?.action);
  });

  it('returns null after a normal well-executed ride', () => {
    const week = makeWeek();
    const goodRide: RideRecord = {
      workoutId: week[4].id,
      date: '2026-12-18',
      feeling: 'good',
      notes: '',
      rpe: 6,
      structuredFeeling: 'good',
    };
    const proposal = generatePostRideProposal({
      today: '2026-12-18',
      completedRide: goodRide,
      upcomingWorkouts: week,
      completedRides: [goodRide],
      profile: BASE_PROFILE,
    });
    expect(proposal).toBeNull();
  });
});

// ── 5. Coach chat proposal detection ──────────────────────────────────────

describe('detectCoachProposalFromMessage', () => {
  const today = '2026-12-18';

  it('detects shortening requests with explicit minutes', () => {
    const week = makeWeek();
    const p = detectCoachProposalFromMessage({
      message: 'I only have 45 mins today, can we shorten it?',
      today,
      todayWorkout: week[4],
      weekWorkouts: week,
      completedRides: [],
    });
    expect(p?.action).toBe('shorten');
    expect(p?.newDurationMins).toBe(45);
  });

  it('detects reschedule requests ("move today to tomorrow")', () => {
    const week = makeWeek();
    const p = detectCoachProposalFromMessage({
      message: "Can we move today's workout to tomorrow?",
      today,
      todayWorkout: week[4],
      weekWorkouts: week,
      completedRides: [],
    });
    expect(p?.action).toBe('reschedule');
    expect(p?.targetDate).toBe('2026-12-18');
    expect(p?.swapWithDate).toBe('2026-12-19');
  });

  it('detects recovery ride requests', () => {
    const week = makeWeek();
    const p = detectCoachProposalFromMessage({
      message: 'I am too tired for intervals, can I do a recovery ride instead?',
      today,
      todayWorkout: week[4],
      weekWorkouts: week,
      completedRides: [],
    });
    expect(p?.action).toBe('replace_with_recovery');
    expect(p?.newType).toBe('recovery');
  });

  it('detects illness/fever and proposes full rest with safety notice', () => {
    const week = makeWeek();
    const p = detectCoachProposalFromMessage({
      message: 'I woke up with a fever and feel sick',
      today,
      todayWorkout: week[4],
      weekWorkouts: week,
      completedRides: [],
    });
    expect(p?.action).toBe('replace_with_rest');
    expect(p?.safetyNotice).toBeTruthy();
  });
});

// ── 6. Non-destructive proposal application & load invariants ─────────────

describe('applyProposedChange', () => {
  it('shortens a workout without increasing TSS and preserves all other workouts', () => {
    const week = makeWeek();
    const original = week[4]; // 60m vo2max
    const res = applyProposedChange({
      workouts: week,
      completedRides: [],
      proposal: {
        id: 'p1',
        action: 'shorten',
        targetDate: '2026-12-18',
        newDurationMins: 45,
        title: 'Shorten to 45 min',
        reason: 'Time constraint',
        createdAt: Date.now(),
        status: 'pending',
        source: 'coach',
      },
      ftp: 240,
      goal: 'fitness',
      today: '2026-12-18',
      buildWorkout: mockBuildWorkout,
    });
    expect(res.applied).toBe(true);
    expect(res.workouts[4].durationMins).toBe(45);
    expect(res.workouts[4].tss).toBeLessThanOrEqual(original.tss);
    expect(res.workouts[0]).toEqual(week[0]);
    expect(res.workouts[6]).toEqual(week[6]);
  });

  it('reschedules by swapping sessions cleanly without increasing weekly TSS', () => {
    const week = makeWeek();
    const totalBefore = week.reduce((s, w) => s + w.tss, 0);
    const res = applyProposedChange({
      workouts: week,
      completedRides: [],
      proposal: {
        id: 'p2',
        action: 'reschedule',
        targetDate: '2026-12-18',
        swapWithDate: '2026-12-19',
        title: 'Move today to Saturday',
        reason: 'Busy Friday',
        createdAt: Date.now(),
        status: 'pending',
        source: 'coach',
      },
      ftp: 240,
      goal: 'fitness',
      today: '2026-12-18',
      buildWorkout: mockBuildWorkout,
    });
    expect(res.applied).toBe(true);
    expect(res.workouts[4].type).toBe('rest');
    expect(res.workouts[5].type).toBe('vo2max');
    const totalAfter = res.workouts.reduce((s, w) => s + w.tss, 0);
    expect(totalAfter).toBe(totalBefore);
  });

  it('REFUSES to modify a completed workout (preserves historical records)', () => {
    const week = makeWeek();
    const completed: RideRecord[] = [
      { workoutId: week[4].id, date: '2026-12-18', feeling: 'good', notes: '', rpe: 7 },
    ];
    const res = applyProposedChange({
      workouts: week,
      completedRides: completed,
      proposal: {
        id: 'p3',
        action: 'replace_with_recovery',
        targetDate: '2026-12-18',
        newType: 'recovery',
        newDurationMins: 30,
        title: 'Recovery',
        reason: 'Test',
        createdAt: Date.now(),
        status: 'pending',
        source: 'checkin',
      },
      ftp: 240,
      goal: 'fitness',
      today: '2026-12-18',
      buildWorkout: mockBuildWorkout,
    });
    expect(res.applied).toBe(false);
    expect(res.workouts).toBe(week);
  });

  it('REFUSES to modify a past workout date', () => {
    const week = makeWeek();
    const res = applyProposedChange({
      workouts: week,
      completedRides: [],
      proposal: {
        id: 'p4',
        action: 'replace_with_rest',
        targetDate: '2026-12-16',
        title: 'Rest',
        reason: 'Test',
        createdAt: Date.now(),
        status: 'pending',
        source: 'coach',
      },
      ftp: 240,
      goal: 'fitness',
      today: '2026-12-18',
      buildWorkout: mockBuildWorkout,
    });
    expect(res.applied).toBe(false);
  });

  it('stepDownIntensity never steps upward', () => {
    expect(stepDownIntensity('vo2max')).toBe('tempo');
    expect(stepDownIntensity('threshold')).toBe('endurance');
    expect(stepDownIntensity('tempo')).toBe('endurance');
    expect(stepDownIntensity('endurance')).toBe('recovery');
    expect(stepDownIntensity('recovery')).toBe('rest');
    expect(stepDownIntensity('rest')).toBe('rest');
  });
});
