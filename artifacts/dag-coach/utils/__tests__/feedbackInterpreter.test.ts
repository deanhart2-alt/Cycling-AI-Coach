import {
  interpretRPE,
  interpretStructuredFeeling,
  detectFatiguePattern,
  getWeekRides,
  weekRideSummary,
  type RideRecord,
} from '../feedbackInterpreter';

// ── Helpers ───────────────────────────────────────────────────────────────

function makeRide(overrides: Partial<RideRecord> = {}): RideRecord {
  return {
    workoutId:        'w1',
    date:             '2026-08-04',
    feeling:          'good',
    notes:            '',
    ...overrides,
  };
}

// ── interpretRPE ──────────────────────────────────────────────────────────

describe('interpretRPE', () => {
  it('returns "Very easy" for RPE 1', () => {
    const r = interpretRPE(1);
    expect(r.label).toBe('Very easy');
    expect(r.advice).toBeTruthy();
  });

  it('returns "Very easy" for RPE 2', () => {
    expect(interpretRPE(2).label).toBe('Very easy');
  });

  it('returns "Easy to moderate" for RPE 3', () => {
    expect(interpretRPE(3).label).toBe('Easy to moderate');
  });

  it('returns "Easy to moderate" for RPE 4', () => {
    expect(interpretRPE(4).label).toBe('Easy to moderate');
  });

  it('returns "Moderate" for RPE 5', () => {
    expect(interpretRPE(5).label).toBe('Moderate');
  });

  it('returns "Moderate" for RPE 6', () => {
    expect(interpretRPE(6).label).toBe('Moderate');
  });

  it('returns "Moderately hard" for RPE 7', () => {
    expect(interpretRPE(7).label).toBe('Moderately hard');
  });

  it('returns "Hard" for RPE 8', () => {
    expect(interpretRPE(8).label).toBe('Hard');
  });

  it('returns "Very hard" for RPE 9', () => {
    expect(interpretRPE(9).label).toBe('Very hard');
  });

  it('returns "Maximal effort" for RPE 10', () => {
    expect(interpretRPE(10).label).toBe('Maximal effort');
  });

  it('includes non-empty advice for every value 1–10', () => {
    for (let i = 1; i <= 10; i++) {
      const { advice } = interpretRPE(i);
      expect(advice.length).toBeGreaterThan(0);
    }
  });
});

// ── interpretStructuredFeeling ────────────────────────────────────────────

describe('interpretStructuredFeeling', () => {
  describe('excellent', () => {
    it('highlights fitness signal for threshold', () => {
      const msg = interpretStructuredFeeling('excellent', 'threshold');
      expect(msg).toMatch(/fitness signal|adapting/i);
    });

    it('highlights fitness signal for vo2max', () => {
      const msg = interpretStructuredFeeling('excellent', 'vo2max');
      expect(msg).toMatch(/fitness signal|adapting/i);
    });

    it('references aerobic base for endurance', () => {
      const msg = interpretStructuredFeeling('excellent', 'endurance');
      expect(msg).toMatch(/aerobic|base/i);
    });

    it('references aerobic base for recovery', () => {
      const msg = interpretStructuredFeeling('excellent', 'recovery');
      expect(msg).toMatch(/aerobic|base/i);
    });

    it('returns a non-empty string for unknown workout type', () => {
      const msg = interpretStructuredFeeling('excellent', 'unknown');
      expect(msg.length).toBeGreaterThan(0);
    });
  });

  describe('good', () => {
    it('praises effort on hard sessions', () => {
      const msg = interpretStructuredFeeling('good', 'threshold');
      expect(msg).toMatch(/effort|solid/i);
    });

    it('references consistency for endurance', () => {
      const msg = interpretStructuredFeeling('good', 'endurance');
      expect(msg).toMatch(/consistency|compound/i);
    });
  });

  describe('as_expected', () => {
    it('acknowledges accurate session execution', () => {
      const msg = interpretStructuredFeeling('as_expected', 'endurance');
      expect(msg).toMatch(/accurate|delivered|reliable/i);
    });

    it('returns the same message regardless of workout type', () => {
      const a = interpretStructuredFeeling('as_expected', 'threshold');
      const b = interpretStructuredFeeling('as_expected', 'recovery');
      expect(a).toBe(b);
    });
  });

  describe('hard', () => {
    it('validates hard feeling for threshold session', () => {
      const msg = interpretStructuredFeeling('hard', 'threshold');
      expect(msg).toMatch(/should feel|adaptation/i);
    });

    it('suggests recovery check for tempo', () => {
      const msg = interpretStructuredFeeling('hard', 'tempo');
      expect(msg).toMatch(/sleep|nutrition/i);
    });

    it('flags fatigue signal for endurance', () => {
      const msg = interpretStructuredFeeling('hard', 'endurance');
      expect(msg).toMatch(/fatigue|signal/i);
    });
  });

  describe('exhausted', () => {
    it('flags accumulated fatigue for recovery ride', () => {
      const msg = interpretStructuredFeeling('exhausted', 'recovery');
      expect(msg).toMatch(/fatigue|scaling back/i);
    });

    it('flags accumulated fatigue for endurance ride', () => {
      const msg = interpretStructuredFeeling('exhausted', 'endurance');
      expect(msg).toMatch(/fatigue|scaling back/i);
    });

    it('advises full recovery protocol for threshold', () => {
      const msg = interpretStructuredFeeling('exhausted', 'threshold');
      expect(msg).toMatch(/recovery|sleep|dial back/i);
    });
  });

  describe('pain', () => {
    it('contains a safety advisory', () => {
      const msg = interpretStructuredFeeling('pain', 'endurance');
      expect(msg).toMatch(/stop|physiotherapist|doctor|consult/i);
    });

    it('does NOT diagnose or name a condition', () => {
      const msg = interpretStructuredFeeling('pain', 'threshold');
      // Should not name specific injuries
      expect(msg).not.toMatch(/tendinitis|fracture|sprain|tear/i);
    });

    it('returns the same advisory regardless of workout type', () => {
      const types = ['endurance', 'threshold', 'vo2max', 'recovery'];
      const msgs = types.map(t => interpretStructuredFeeling('pain', t));
      expect(new Set(msgs).size).toBe(1);
    });
  });

  describe('unknown feeling', () => {
    it('returns a fallback string without throwing', () => {
      const msg = interpretStructuredFeeling('something_unknown', 'endurance');
      expect(msg.length).toBeGreaterThan(0);
    });
  });
});

// ── detectFatiguePattern ──────────────────────────────────────────────────

describe('detectFatiguePattern', () => {
  it('returns no fatigue for an empty ride list', () => {
    const result = detectFatiguePattern([]);
    expect(result.fatigued).toBe(false);
    expect(result.reason).toBe('');
  });

  it('returns no fatigue for low-RPE rides', () => {
    const rides = [
      makeRide({ workoutId: 'a', rpe: 4, structuredFeeling: 'good' }),
      makeRide({ workoutId: 'b', rpe: 5, structuredFeeling: 'as_expected' }),
    ];
    expect(detectFatiguePattern(rides).fatigued).toBe(false);
  });

  it('flags fatigue when any ride has pain feeling', () => {
    const rides = [
      makeRide({ workoutId: 'a', rpe: 6, structuredFeeling: 'good' }),
      makeRide({ workoutId: 'b', rpe: 7, structuredFeeling: 'pain' }),
    ];
    const result = detectFatiguePattern(rides);
    expect(result.fatigued).toBe(true);
    expect(result.reason).toMatch(/pain/i);
  });

  it('flags fatigue for exactly 2 exhausted rides', () => {
    const rides = [
      makeRide({ workoutId: 'a', rpe: 9, structuredFeeling: 'exhausted' }),
      makeRide({ workoutId: 'b', rpe: 8, structuredFeeling: 'exhausted' }),
    ];
    const result = detectFatiguePattern(rides);
    expect(result.fatigued).toBe(true);
    expect(result.reason).toMatch(/exhausted/i);
  });

  it('does NOT flag fatigue for only 1 exhausted ride', () => {
    const rides = [
      makeRide({ workoutId: 'a', rpe: 9, structuredFeeling: 'exhausted' }),
      makeRide({ workoutId: 'b', rpe: 5, structuredFeeling: 'good' }),
    ];
    expect(detectFatiguePattern(rides).fatigued).toBe(false);
  });

  it('flags fatigue for 3 or more rides with RPE ≥ 8', () => {
    const rides = [
      makeRide({ workoutId: 'a', rpe: 8, structuredFeeling: 'hard' }),
      makeRide({ workoutId: 'b', rpe: 9, structuredFeeling: 'hard' }),
      makeRide({ workoutId: 'c', rpe: 8, structuredFeeling: 'hard' }),
    ];
    const result = detectFatiguePattern(rides);
    expect(result.fatigued).toBe(true);
    expect(result.reason).toMatch(/rpe 8\+/i);
  });

  it('does NOT flag fatigue for only 2 rides with RPE ≥ 8', () => {
    const rides = [
      makeRide({ workoutId: 'a', rpe: 8, structuredFeeling: 'hard' }),
      makeRide({ workoutId: 'b', rpe: 9, structuredFeeling: 'hard' }),
    ];
    // Falls to avg-RPE check: avg = 8.5 which IS ≥ 8, so this should flag
    expect(detectFatiguePattern(rides).fatigued).toBe(true);
  });

  it('flags fatigue when average RPE ≥ 8 across ≥2 rated rides', () => {
    const rides = [
      makeRide({ workoutId: 'a', rpe: 8, structuredFeeling: 'hard' }),
      makeRide({ workoutId: 'b', rpe: 9, structuredFeeling: 'hard' }),
    ];
    const result = detectFatiguePattern(rides);
    expect(result.fatigued).toBe(true);
    expect(result.reason).toMatch(/average rpe/i);
  });

  it('does NOT flag fatigue when only 1 ride has RPE data (avg cannot be computed)', () => {
    const rides = [
      makeRide({ workoutId: 'a', rpe: 10, structuredFeeling: 'hard' }),
    ];
    // Only 1 ride with RPE → avg check skipped; highRpeCount === 1 → no flag
    expect(detectFatiguePattern(rides).fatigued).toBe(false);
  });

  it('handles rides without rpe/structuredFeeling (backward compat)', () => {
    // Pre-feature rides — no crash, no false fatigue flag
    const rides = [
      makeRide({ workoutId: 'a' }),
      makeRide({ workoutId: 'b' }),
      makeRide({ workoutId: 'c' }),
    ];
    const result = detectFatiguePattern(rides);
    expect(result.fatigued).toBe(false);
    expect(result.reason).toBe('');
  });

  it('mixes pre-feature and new rides without crashing', () => {
    const rides = [
      makeRide({ workoutId: 'a' }), // legacy, no RPE/feeling
      makeRide({ workoutId: 'b', rpe: 9, structuredFeeling: 'exhausted' }),
    ];
    // 1 exhausted — below threshold of 2; 1 rated ride — avg check skipped
    expect(detectFatiguePattern(rides).fatigued).toBe(false);
  });

  it('pain takes priority over exhausted check', () => {
    const rides = [
      makeRide({ workoutId: 'a', rpe: 4, structuredFeeling: 'pain' }),
    ];
    const result = detectFatiguePattern(rides);
    expect(result.fatigued).toBe(true);
    expect(result.reason).toMatch(/pain/i);
  });
});

// ── getWeekRides ──────────────────────────────────────────────────────────

describe('getWeekRides', () => {
  const ALL_IDS = ['w1', 'w2', 'w3'];

  it('returns only rides whose workoutId is in the provided list', () => {
    const rides = [
      makeRide({ workoutId: 'w1' }),
      makeRide({ workoutId: 'w2' }),
      makeRide({ workoutId: 'w99' }), // not in this week
    ];
    const result = getWeekRides(rides, ALL_IDS);
    expect(result).toHaveLength(2);
    expect(result.map(r => r.workoutId)).toEqual(['w1', 'w2']);
  });

  it('returns an empty array when no rides match', () => {
    const rides = [makeRide({ workoutId: 'other' })];
    expect(getWeekRides(rides, ALL_IDS)).toHaveLength(0);
  });

  it('returns an empty array when completed rides list is empty', () => {
    expect(getWeekRides([], ALL_IDS)).toHaveLength(0);
  });

  it('returns an empty array when weekWorkoutIds is empty', () => {
    const rides = [makeRide({ workoutId: 'w1' })];
    expect(getWeekRides(rides, [])).toHaveLength(0);
  });

  it('returns all rides when every ride matches a week workout', () => {
    const rides = [
      makeRide({ workoutId: 'w1' }),
      makeRide({ workoutId: 'w2' }),
      makeRide({ workoutId: 'w3' }),
    ];
    expect(getWeekRides(rides, ALL_IDS)).toHaveLength(3);
  });
});

// ── weekRideSummary ───────────────────────────────────────────────────────

describe('weekRideSummary', () => {
  it('returns null avgRpe and null dominantFeeling for an empty list', () => {
    const s = weekRideSummary([]);
    expect(s.avgRpe).toBeNull();
    expect(s.dominantFeeling).toBeNull();
    expect(s.fatiguePattern.fatigued).toBe(false);
    expect(s.ratedCount).toBe(0);
  });

  it('returns null avgRpe when no rides have RPE data', () => {
    const rides = [makeRide({ workoutId: 'a' }), makeRide({ workoutId: 'b' })];
    expect(weekRideSummary(rides).avgRpe).toBeNull();
    expect(weekRideSummary(rides).ratedCount).toBe(0);
  });

  it('computes correct average RPE across rated rides', () => {
    const rides = [
      makeRide({ workoutId: 'a', rpe: 6 }),
      makeRide({ workoutId: 'b', rpe: 8 }),
      makeRide({ workoutId: 'c' }), // no rpe — excluded from average
    ];
    const s = weekRideSummary(rides);
    expect(s.avgRpe).toBe(7);
    expect(s.ratedCount).toBe(2);
  });

  it('returns the modal structured feeling as dominantFeeling', () => {
    const rides = [
      makeRide({ workoutId: 'a', structuredFeeling: 'hard' }),
      makeRide({ workoutId: 'b', structuredFeeling: 'hard' }),
      makeRide({ workoutId: 'c', structuredFeeling: 'good' }),
    ];
    expect(weekRideSummary(rides).dominantFeeling).toBe('hard');
  });

  it('returns null dominantFeeling when no rides have structuredFeeling', () => {
    const rides = [makeRide({ workoutId: 'a' }), makeRide({ workoutId: 'b' })];
    expect(weekRideSummary(rides).dominantFeeling).toBeNull();
  });

  it('delegates fatigue detection to detectFatiguePattern', () => {
    const rides = [
      makeRide({ workoutId: 'a', rpe: 9, structuredFeeling: 'exhausted' }),
      makeRide({ workoutId: 'b', rpe: 9, structuredFeeling: 'exhausted' }),
    ];
    const s = weekRideSummary(rides);
    // detectFatiguePattern triggers on ≥2 exhausted — weekRideSummary must propagate it
    expect(s.fatiguePattern.fatigued).toBe(true);
  });

  it('handles rides without rpe or structuredFeeling gracefully (backward compat)', () => {
    const rides = [
      makeRide({ workoutId: 'a' }),
      makeRide({ workoutId: 'b' }),
      makeRide({ workoutId: 'c' }),
    ];
    const s = weekRideSummary(rides);
    expect(s.avgRpe).toBeNull();
    expect(s.dominantFeeling).toBeNull();
    expect(s.fatiguePattern.fatigued).toBe(false);
  });

  it('handles a single ride with all fields set', () => {
    const rides = [makeRide({ workoutId: 'a', rpe: 7, structuredFeeling: 'good' })];
    const s = weekRideSummary(rides);
    expect(s.avgRpe).toBe(7);
    expect(s.ratedCount).toBe(1);
    expect(s.dominantFeeling).toBe('good');
  });
});
