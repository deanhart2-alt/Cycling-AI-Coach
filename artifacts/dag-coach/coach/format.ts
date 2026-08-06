/**
 * Display-formatting helpers for the coaching engine.
 * Pure functions with no side-effects — fully unit-testable.
 */

import type { Workout, WorkoutType } from '../types/training';

// ── Labels ────────────────────────────────────────────────────────────────────

const WORKOUT_TYPE_LABELS: Record<WorkoutType, string> = {
  endurance: 'endurance ride',
  tempo:     'tempo session',
  threshold: 'threshold session',
  vo2max:    'VO2max session',
  recovery:  'recovery ride',
  rest:      'rest day',
};

export function fmtWorkoutType(type: WorkoutType | undefined): string {
  return type ? (WORKOUT_TYPE_LABELS[type] ?? 'session') : 'session';
}

/** "Title  (X min · ~Y TSS)" or "Rest day" for rest sessions. */
export function workoutOneLiner(w: Workout): string {
  if (w.type === 'rest') return 'Rest day';
  return `${w.title}  (${w.durationMins} min · ~${w.tss} TSS)`;
}

// ── Goal rationale ────────────────────────────────────────────────────────────

/**
 * Returns a phrase completing "…this session is about ___"
 * given the rider's goal key and the workout type.
 * Keys match GOAL_CONFIG in AppContext exactly.
 */
const GOAL_RATIONALE: Partial<Record<string, Partial<Record<WorkoutType, string>>>> = {
  fitness: {
    endurance:  'building your aerobic engine — the foundation everything else sits on.',
    tempo:      'pushing your lactate threshold up, making "hard" feel progressively easier.',
    threshold:  'raising your FTP — the single most important marker of cycling fitness.',
    vo2max:     'lifting your aerobic ceiling to the level your fitness can eventually grow up to.',
    recovery:   'letting adaptation happen. Gains occur during recovery, not during the ride.',
  },
  faster: {
    endurance:  'building the base that underpins every fast effort.',
    tempo:      'spending time at race pace so it feels more sustainable.',
    threshold:  'directly raising your FTP — more watts at threshold means more speed.',
    vo2max:     'developing the ability to sustain high power output — the speed weapon.',
    recovery:   'clearing fatigue so your next hard session can be genuinely hard.',
  },
  race: {
    endurance:  'banking aerobic base miles — critical even for racers.',
    tempo:      'race-pace conditioning and mental toughness at sustained efforts.',
    threshold:  'building the power you\'ll need in breakaways and on climbs.',
    vo2max:     'sharpening the top-end power that wins races and closes gaps.',
    recovery:   'managing accumulated fatigue — race prep is as much about rest as about work.',
  },
  sportive: {
    endurance:  'building the endurance base for long days in the saddle.',
    tempo:      'training your body to sustain good power output for hours on end.',
    threshold:  'making the climbs and harder sections feel manageable.',
    vo2max:     'giving you something in reserve for the tough moments on the road.',
    recovery:   'protecting you from accumulated fatigue across the training block.',
  },
  weightloss: {
    endurance:  'maximising fat oxidation — Zone 2 is where your body burns the most fat as fuel.',
    tempo:      'elevating your metabolism and building muscle that burns more calories at rest.',
    threshold:  'creating a significant training stimulus for body-composition change.',
    vo2max:     'boosting metabolic rate and cardiovascular capacity.',
    recovery:   'preventing cortisol build-up, which can actively hinder fat loss.',
  },
  wellbeing: {
    endurance:  'quality time on the bike — steady, enjoyable riding that genuinely clears the mind.',
    tempo:      'a satisfying challenge that builds fitness without crushing you.',
    threshold:  'structured training that gives real, measurable progress to feel proud of.',
    vo2max:     'a short, sharp stimulus — done quickly, meaningful results.',
    recovery:   'active recovery that reinforces the habit and feels good in the body.',
  },
  return: {
    endurance:  'gently rebuilding your aerobic engine after time away. Patience here pays off.',
    tempo:      'carefully reintroducing higher intensity as your body readapts.',
    threshold:  'a sign of real progress returning — your body is ready for this.',
    vo2max:     'ambitious but achievable — you\'re further along than you think.',
    recovery:   'just as important as the riding sessions. Your body is rebuilding — support it.',
  },
};

export function goalRationale(goal: string, type: WorkoutType): string {
  return GOAL_RATIONALE[goal]?.[type] ?? 'building your fitness one session at a time.';
}
