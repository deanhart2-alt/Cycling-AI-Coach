import { detectIntent, matchIntent } from '../intents';

describe('matchIntent — regex detectors', () => {
  describe('safety', () => {
    test('stress matches "I am stressed"', () => {
      expect(matchIntent.stress('i am stressed')).toBe(true);
    });
    test('stress matches "totally burned out"', () => {
      expect(matchIntent.stress('totally burned out')).toBe(true);
    });
    test('lowMotivation matches "can\'t be bothered"', () => {
      expect(matchIntent.lowMotivation("can't be bothered today")).toBe(true);
    });
    test('mentalHealth matches "feeling down"', () => {
      expect(matchIntent.mentalHealth('i have been feeling down')).toBe(true);
    });
    test('cycle matches "luteal phase"', () => {
      expect(matchIntent.cycle('i am in my luteal phase')).toBe(true);
    });
    test('injury matches "knee pain"', () => {
      expect(matchIntent.injury('i have knee pain')).toBe(true);
    });
    test('injury does NOT match "hurt feelings" (hurt + le avoidance)', () => {
      // "hurtle" should not match injury — the (?!le) lookahead prevents it
      expect(matchIntent.injury('she hurtles down the road')).toBe(false);
    });
  });

  describe('plan-aware', () => {
    test('preBriefing matches "brief me"', () => {
      expect(matchIntent.preBriefing('brief me on today')).toBe(true);
    });
    test('preBriefing matches "what\'s today\'s session"', () => {
      expect(matchIntent.preBriefing("what's today's session")).toBe(true);
    });
    test('postRide matches "just finished"', () => {
      expect(matchIntent.postRide('just finished my ride')).toBe(true);
    });
    test('weekOverview matches "how\'s my week"', () => {
      expect(matchIntent.weekOverview("how's my week")).toBe(true);
    });
    test('workoutWhy matches "why am i doing this"', () => {
      expect(matchIntent.workoutWhy('why am i doing this workout')).toBe(true);
    });
    test('skipAdjust matches "can i skip"', () => {
      expect(matchIntent.skipAdjust('can i skip today')).toBe(true);
    });
    test('fatigueIllness matches "dead legs"', () => {
      expect(matchIntent.fatigueIllness('my legs are dead today')).toBe(true);
    });
  });

  describe('knowledge', () => {
    test('ftpZones matches "what are my zones"', () => {
      expect(matchIntent.ftpZones('what are my training zones')).toBe(true);
    });
    test('ftpZones matches "FTP"', () => {
      expect(matchIntent.ftpZones('what is my ftp')).toBe(true);
    });
    test('zone2 matches "zone 2"', () => {
      expect(matchIntent.zone2('tell me about zone 2')).toBe(true);
    });
    test('nutrition matches "what should i eat"', () => {
      expect(matchIntent.nutrition('what should i eat before riding')).toBe(true);
    });
    test('sleep matches "can\'t sleep"', () => {
      expect(matchIntent.sleep("i can't sleep well")).toBe(true);
    });
    test('cadence matches "rpm"', () => {
      expect(matchIntent.cadence('what rpm should i target')).toBe(true);
    });
    test('zwift matches "turbo"', () => {
      expect(matchIntent.zwift('i ride on a turbo trainer')).toBe(true);
    });
    test('busy matches "work got in the way"', () => {
      expect(matchIntent.busy('work got in the way today')).toBe(true);
    });
  });
});

describe('detectIntent — priority chain', () => {
  test('safety takes priority over plan — stress beats preBriefing', () => {
    expect(detectIntent('i am so stressed, brief me on today')).toBe('safety.stress');
  });
  test('injury is priority 1', () => {
    expect(detectIntent('i have sharp knee pain')).toBe('safety.injury');
  });
  test('preBriefing is priority 2', () => {
    expect(detectIntent('brief me on today')).toBe('plan.preBriefing');
  });
  test('postRide is priority 2', () => {
    expect(detectIntent('just finished my session')).toBe('plan.postRide');
  });
  test('fatigue is priority 2', () => {
    expect(detectIntent('my legs are dead')).toBe('plan.fatigue');
  });
  test('weekOverview is priority 2', () => {
    expect(detectIntent("how's my week looking")).toBe('plan.weekOverview');
  });
  test('skipAdjust is priority 2', () => {
    expect(detectIntent('can i skip today')).toBe('plan.skipAdjust');
  });
  test('ftpZones is priority 3', () => {
    expect(detectIntent('show me my training zones')).toBe('knowledge.ftpZones');
  });
  test('zone2 is priority 3', () => {
    expect(detectIntent('tell me about zone 2')).toBe('knowledge.zone2');
  });
  test('sleep is priority 3', () => {
    expect(detectIntent("i can't sleep")).toBe('knowledge.sleep');
  });
  test('greeting resolves to plan.greeting', () => {
    expect(detectIntent('hey there')).toBe('plan.greeting');
  });
  test('unrecognised message falls back', () => {
    expect(detectIntent('the weather is lovely today')).toBe('fallback');
  });
  test('empty string falls back', () => {
    expect(detectIntent('')).toBe('fallback');
  });
  test('mood maps to safety.mentalHealth', () => {
    expect(detectIntent('feeling anxious about tomorrow')).toBe('safety.mentalHealth');
  });
});
