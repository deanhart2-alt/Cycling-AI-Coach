/**
 * Intent detection for the coaching engine.
 *
 * matchIntent — object of named regex testers. Each is a pure function
 *   (m: string) => boolean on a lowercased message. Use these directly
 *   in tests to verify coverage.
 *
 * detectIntent — consumes the priority-ordered chain and returns the first
 *   matching Intent. Mirrors the four-priority structure in coachReply.
 */

import type { Intent } from './types';

// ── Regex detectors ───────────────────────────────────────────────────────────

export const matchIntent: Record<string, (m: string) => boolean> = {
  // Safety
  stress:         (m) => /stress(?:ed)?|burned? out|overwhelmed/.test(m),
  lowMotivation:  (m) => /low motivation|can'?t be bothered|no motivation|unmotivated|don'?t feel like/.test(m),
  mentalHealth:   (m) => /mental health|mental wellbeing|depression|feeling (?:down|low)/.test(m),
  mood:           (m) => /\bmood\b|anxious|anxiety/.test(m),
  cycle:          (m) => /\bcycle\b|period|menstrual|hormones|\bpms\b|luteal|follicular|ovulation/.test(m),
  injury:         (m) => /(?:sharp |knee |hip |back |ankle |shoulder )?(?:pain|hurt(?!le)|injur(?:y|ed)|strain|pulled)\b|sore (?:knee|hip|back|ankle|shoulder)/.test(m),

  // Plan-aware
  greeting:       (m) => /^(hi|hey|hello|good morning|good afternoon|good evening|hiya|howdy)\b/.test(m),
  fatigueIllness: (m) => /tired|fatigue|exhausted|wrecked|dead legs|legs (?:are |feel )?dead|sick|\bill\b|illness|\bcold\b|fever|unwell|sore (?:legs?|muscles?)/.test(m),
  preBriefing:    (m) => /brief(?:ing)? me|pre.?ride|before (?:my |the )?(?:ride|session|workout)|about to (?:ride|train)|ready to (?:ride|train|go)|(?:what(?:'s| is)|what do i have) (?:today|my session|on today|planned)|(?:today'?s|todays) (?:session|workout|ride|training)|tell me about today|what(?:'s| is) (?:today|on today|planned today|my workout)/.test(m),
  postRide:       (m) => /just (?:finished|done|completed|ridden)|finished (?:my |the )?(?:ride|session|workout)|done (?:my |the )?(?:ride|session|workout)|how (?:did|was) (?:i do|it go|that go|my (?:ride|session))|completed (?:my|the|a) (?:ride|session|workout)|after (?:my |the )?(?:ride|session)|post.?ride/.test(m),
  weekOverview:   (m) => /how(?:'s| is) my week|this week(?:'s)? (?:plan|schedule|sessions|workouts?)|week overview|how many sessions|what(?:'s| is) (?:coming up|the plan|left this week)|remaining (?:sessions?|workouts?|this week)|week (?:progress|summary|looking)/.test(m),
  workoutWhy:     (m) => /why (?:this|am i doing(?: this)?|are we doing|today'?s?) (?:workout|session|training|ride)|what(?:'s| is) the (?:point|purpose|reason|goal) (?:of|for) (?:today|this)|explain (?:this|today'?s?) (?:workout|session)|why do i have|why (?:the |a )?(?:threshold|tempo|endurance|vo2max|recovery)/.test(m),
  skipAdjust:     (m) => /can i skip|should i skip|miss(?:ing)? (?:today|this)|can'?t ride|no time today|too busy today|not going to (?:ride|train)|skip (?:today|this session)|won'?t make it/.test(m),

  // Knowledge
  ftpZones:       (m) => /\bftp\b|fitness test|power test|training zones?|my zones?|zone \d/.test(m),
  zone2:          (m) => /zone 2|\bz2\b|easy ride|\bbase\b/.test(m),
  nutrition:      (m) => /nutrition|what (?:to |should i )?eat|carbs?|protein|fuel|pre.?ride (?:snack|meal)|energy (?:drink|gel)|\bgel\b/.test(m),
  sleep:          (m) => /\bsleep\b|sleeping|insomnia|can'?t sleep/.test(m),
  cadence:        (m) => /cadence|\brpm\b|\bspin\b|pedal(?:l?ing)/.test(m),
  zwift:          (m) => /zwift|indoor (?:ride|training|workout)|\bturbo\b|\btrainer\b/.test(m),
  raceGoal:       (m) => /\brace\b|\bevent\b|target event|sportive|gran fondo/.test(m),
  weightBody:     (m) => /\bweight\b|lose weight|lighter|lean(?:er)?|\bdiet\b|body (?:comp|composition|fat)/.test(m),
  busy:           (m) => /\bbusy\b|juggling|life (?:gets?|got) in the way|(?:kids|family|work) (?:got|came) in/.test(m),
};

// ── Priority chain ────────────────────────────────────────────────────────────

/**
 * Detects the highest-priority intent for a lowercased user message.
 * Order matches the four-priority chain in getCoachReply().
 */
export function detectIntent(message: string): Intent {
  const m = message.toLowerCase();

  // Priority 1 — safety (always first, no plan context needed)
  if (matchIntent.stress(m))        return 'safety.stress';
  if (matchIntent.lowMotivation(m)) return 'safety.lowMotivation';
  if (matchIntent.mentalHealth(m))  return 'safety.mentalHealth';
  if (matchIntent.mood(m))          return 'safety.mentalHealth';
  if (matchIntent.cycle(m))         return 'safety.cycle';
  if (matchIntent.injury(m))        return 'safety.injury';

  // Priority 2 — plan-aware
  if (matchIntent.preBriefing(m))    return 'plan.preBriefing';
  if (matchIntent.postRide(m))       return 'plan.postRide';
  if (matchIntent.fatigueIllness(m)) return 'plan.fatigue';
  if (matchIntent.weekOverview(m))   return 'plan.weekOverview';
  if (matchIntent.workoutWhy(m))     return 'plan.workoutWhy';
  if (matchIntent.skipAdjust(m))     return 'plan.skipAdjust';
  if (matchIntent.greeting(m))       return 'plan.greeting';

  // Priority 3 — knowledge (zone2 before ftpZones so "zone 2" hits the right handler)
  if (matchIntent.zone2(m))      return 'knowledge.zone2';
  if (matchIntent.ftpZones(m))   return 'knowledge.ftpZones';
  if (matchIntent.nutrition(m))  return 'knowledge.nutrition';
  if (matchIntent.sleep(m))      return 'knowledge.sleep';
  if (matchIntent.cadence(m))    return 'knowledge.cadence';
  if (matchIntent.zwift(m))      return 'knowledge.zwift';
  if (matchIntent.raceGoal(m))   return 'knowledge.race';
  if (matchIntent.weightBody(m)) return 'knowledge.weight';
  if (matchIntent.busy(m))       return 'knowledge.busy';

  return 'fallback';
}
