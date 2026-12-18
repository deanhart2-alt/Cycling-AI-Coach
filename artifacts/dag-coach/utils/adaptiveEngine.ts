/**
 * Adaptive & cycle-aware training engine.
 *
 * Pure TypeScript module — zero React/AsyncStorage imports so every rule is
 * deterministic and unit-testable in isolation.
 *
 * Core design principles:
 *  1. Rider confirmation required — proposals are generated, never auto-applied.
 *  2. Historical data immutable — completed rides and past workouts are never altered.
 *  3. No unnecessary load increases — adaptive changes only maintain or reduce TSS.
 *  4. Symptom-led cycle support — optional menstrual cycle symptoms & individual
 *     feedback inform adjustments; cycle phase alone NEVER forces a downgrade.
 *  5. Recovery & illness safeguards — fever/systemic illness or pain/injury always
 *     override training with non-diagnostic rest/recovery guidance.
 */

import { detectFatiguePattern, type RideRecord } from './feedbackInterpreter';

// ── Shared lightweight types (structurally compatible with AppContext) ────

export type WorkoutType =
  | 'endurance'
  | 'tempo'
  | 'threshold'
  | 'vo2max'
  | 'recovery'
  | 'rest';

export interface AdaptiveWorkout {
  id: string;
  date: string;
  title: string;
  type: WorkoutType;
  durationMins: number;
  tss: number;
  [key: string]: any;
}

export interface AdaptiveProfile {
  ftp: string;
  goal: string;
  daysAvailable?: string[];
  cycleAwareCoaching?: boolean;
  cyclePhase?: string;
  cycleSymptoms?: string[];
}

export type EnergyLevel = 'great' | 'good' | 'tired' | 'not_feeling';
export type ReadinessLevel = 'low' | 'moderate' | 'high';
export type SleepQuality = 'poor' | 'ok' | 'good';
export type HealthFlag = 'none' | 'mild_illness' | 'fever_or_sick' | 'pain_or_injury';

export interface DailyCheckin {
  date: string;
  energy: EnergyLevel;
  sleep?: SleepQuality;
  fatigue?: ReadinessLevel;
  stress?: ReadinessLevel;
  availableMins?: number;
  healthFlag?: HealthFlag;
  /** Optional daily cycle symptoms reported by the rider (only when cycleAwareCoaching is enabled) */
  cycleSymptoms?: string[];
  updatedAt?: number;
}

export type WorkoutAdjustmentAction =
  | 'shorten'
  | 'reduce_intensity'
  | 'replace_with_recovery'
  | 'replace_with_rest'
  | 'reschedule';

export type ProposalStatus = 'pending' | 'accepted' | 'dismissed';

export interface ProposedWorkoutChange {
  id: string;
  action: WorkoutAdjustmentAction;
  targetDate: string;
  swapWithDate?: string;
  newType?: WorkoutType;
  newDurationMins?: number;
  title: string;
  reason: string;
  safetyNotice?: string;
  createdAt: number;
  status: ProposalStatus;
  source: 'checkin' | 'post_ride' | 'coach';
}

export type ReadinessStatus = 'ready' | 'caution' | 'recover' | 'rest_required';

export interface ReadinessAssessment {
  status: ReadinessStatus;
  /** 0 (rest required) to 100 (fully ready) */
  score: number;
  reasons: string[];
  safetyNotice?: string;
}

// ── Constants ─────────────────────────────────────────────────────────────

const HARD_TYPES = new Set<WorkoutType>(['tempo', 'threshold', 'vo2max']);

const HIGH_IMPACT_CYCLE_SYMPTOMS = new Set([
  'severe cramps',
  'cramps',
  'migraine',
  'heavy bleeding',
  'nausea',
  'fatigue',
  'poor sleep',
  'dizziness',
]);

const MODERATE_CYCLE_SYMPTOMS = new Set([
  'low energy',
  'headache',
  'bloating',
  'back pain',
  'joint aches',
  'mood changes',
]);

const VALID_ENERGY = new Set<EnergyLevel>(['great', 'good', 'tired', 'not_feeling']);

// ── Storage compatibility helper ──────────────────────────────────────────

/**
 * Parses a stored check-in value from AsyncStorage.
 * Backward compatible with legacy plain-string values ('great' | 'good' | 'tired' | 'not_feeling').
 */
export function parseStoredCheckin(raw: string | null, fallbackDate: string): DailyCheckin | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (VALID_ENERGY.has(trimmed as EnergyLevel)) {
    return { date: fallbackDate, energy: trimmed as EnergyLevel };
  }
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object' && VALID_ENERGY.has(parsed.energy)) {
      return {
        date: typeof parsed.date === 'string' ? parsed.date : fallbackDate,
        energy: parsed.energy,
        sleep: parsed.sleep,
        fatigue: parsed.fatigue,
        stress: parsed.stress,
        availableMins: typeof parsed.availableMins === 'number' ? parsed.availableMins : undefined,
        healthFlag: parsed.healthFlag,
        cycleSymptoms: Array.isArray(parsed.cycleSymptoms) ? parsed.cycleSymptoms : undefined,
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : undefined,
      };
    }
  } catch {
    // Ignore corrupt JSON
  }
  return null;
}

// ── Intensity helpers ─────────────────────────────────────────────────────

export function isHardWorkoutType(type: WorkoutType): boolean {
  return HARD_TYPES.has(type);
}

/**
 * Steps a workout down by one intensity tier without ever increasing load.
 */
export function stepDownIntensity(type: WorkoutType): WorkoutType {
  switch (type) {
    case 'vo2max':    return 'tempo';
    case 'threshold': return 'endurance';
    case 'tempo':     return 'endurance';
    case 'endurance': return 'recovery';
    case 'recovery':  return 'rest';
    case 'rest':      return 'rest';
  }
}

function minDurationForType(type: WorkoutType): number {
  switch (type) {
    case 'rest':      return 0;
    case 'recovery':  return 20;
    case 'endurance': return 30;
    case 'tempo':     return 45;
    case 'threshold': return 45;
    case 'vo2max':    return 40;
  }
}

// ── Readiness evaluation ──────────────────────────────────────────────────

/**
 * Evaluates rider readiness from today's check-in, recent completed rides, and
 * optional cycle symptoms (never making assumptions from cycle phase alone).
 */
export function evaluateReadiness(
  checkin: DailyCheckin | null,
  recentRides: RideRecord[],
  profile: AdaptiveProfile | null,
): ReadinessAssessment {
  const reasons: string[] = [];

  // ── 1. Hard illness / pain safeguards (highest priority) ────────────────
  if (checkin?.healthFlag === 'fever_or_sick') {
    return {
      status: 'rest_required',
      score: 0,
      reasons: ['You reported fever or systemic illness today.'],
      safetyNotice:
        'Please take a full rest day when you have a fever or systemic illness. Training through illness slows recovery — consult a medical professional if symptoms persist or worsen.',
    };
  }

  if (checkin?.healthFlag === 'pain_or_injury') {
    return {
      status: 'rest_required',
      score: 10,
      reasons: ['You reported physical pain or injury today.'],
      safetyNotice:
        'Avoid intense training while experiencing unexplained pain or injury. If discomfort persists, consult a sports physiotherapist or doctor.',
    };
  }

  // Recent pain reported in post-ride feedback
  const fatiguePattern = detectFatiguePattern(recentRides);
  const recentPain = recentRides.some(r => r.structuredFeeling === 'pain');
  if (recentPain) {
    return {
      status: 'rest_required',
      score: 15,
      reasons: ['You reported pain or discomfort on a recent ride this week.'],
      safetyNotice:
        'Protect your recovery until the discomfort is resolved. Consult a qualified clinician if pain continues.',
    };
  }

  if (checkin?.healthFlag === 'mild_illness') {
    return {
      status: 'recover',
      score: 30,
      reasons: ['You reported mild illness symptoms today.'],
      safetyNotice:
        'With mild above-the-neck symptoms, keep any riding strictly easy Zone 1 or take full rest — stop immediately if you feel worse.',
    };
  }

  // ── 2. Weighted readiness score (starts at 100, deducts for stressors) ──
  let score = 100;

  // Daily energy
  if (checkin?.energy === 'not_feeling') {
    score -= 50;
    reasons.push('You logged needing an easy day.');
  } else if (checkin?.energy === 'tired') {
    score -= 25;
    reasons.push('You logged feeling tired today.');
  } else if (checkin?.energy === 'good') {
    score -= 5;
  }

  // Sleep quality
  if (checkin?.sleep === 'poor') {
    score -= 25;
    reasons.push('Poor sleep reduces recovery capacity.');
  } else if (checkin?.sleep === 'ok') {
    score -= 8;
  }

  // Subjective fatigue
  if (checkin?.fatigue === 'high') {
    score -= 30;
    reasons.push('High fatigue reported.');
  } else if (checkin?.fatigue === 'moderate') {
    score -= 12;
  }

  // Life / work stress
  if (checkin?.stress === 'high') {
    score -= 20;
    reasons.push('High stress increases overall physiological load.');
  } else if (checkin?.stress === 'moderate') {
    score -= 8;
  }

  // Cumulative post-ride fatigue pattern
  if (fatiguePattern.fatigued) {
    score -= 30;
    reasons.push(fatiguePattern.reason);
  } else {
    // Check most recent ride for acute RPE >= 9 or exhausted feeling
    const sorted = [...recentRides].sort((a, b) => b.date.localeCompare(a.date));
    const latest = sorted[0];
    if (latest) {
      if (latest.structuredFeeling === 'exhausted') {
        score -= 22;
        reasons.push('Your last logged ride left you feeling exhausted.');
      } else if (latest.rpe !== undefined && latest.rpe >= 9) {
        score -= 18;
        reasons.push(`Your last ride was very hard (RPE ${latest.rpe}/10).`);
      }
    }
  }

  // ── 3. Optional menstrual cycle symptom support (symptom-led ONLY) ──────
  // IMPORTANT: Cycle phase alone NEVER reduces readiness. Only explicit
  // symptoms reported by the rider (today's check-in or active profile symptoms)
  // are factored in when cycleAwareCoaching is enabled.
  if (profile?.cycleAwareCoaching) {
    const rawSymptoms =
      checkin?.cycleSymptoms && checkin.cycleSymptoms.length > 0
        ? checkin.cycleSymptoms
        : (profile.cycleSymptoms ?? []);

    const activeSymptoms = rawSymptoms
      .map(s => s.trim())
      .filter(s => s.length > 0 && s.toLowerCase() !== 'none');

    if (activeSymptoms.length > 0) {
      const highImpact = activeSymptoms.filter(s =>
        HIGH_IMPACT_CYCLE_SYMPTOMS.has(s.toLowerCase()),
      );
      const moderate = activeSymptoms.filter(
        s =>
          !HIGH_IMPACT_CYCLE_SYMPTOMS.has(s.toLowerCase()) &&
          MODERATE_CYCLE_SYMPTOMS.has(s.toLowerCase()),
      );

      if (highImpact.length >= 2) {
        score -= 35;
        reasons.push(`Active cycle symptoms reported (${highImpact.join(', ')}).`);
      } else if (highImpact.length === 1) {
        score -= 22;
        reasons.push(`Active cycle symptom reported (${highImpact[0]}).`);
      } else if (moderate.length >= 2) {
        score -= 16;
        reasons.push(`Cycle symptoms reported (${moderate.join(', ')}).`);
      } else if (moderate.length === 1 && checkin?.energy !== 'great') {
        score -= 8;
        reasons.push(`Cycle symptom noted (${moderate[0]}).`);
      }
    }
  }

  score = Math.max(0, Math.min(100, score));

  let status: ReadinessStatus = 'ready';
  if (score <= 45) status = 'recover';
  else if (score <= 72) status = 'caution';

  return { status, score, reasons };
}

// ── Proposal generators ───────────────────────────────────────────────────

function makeProposalId(prefix: string, date: string): string {
  return `${prefix}-${date}-${Date.now()}`;
}

export interface GenerateAdaptiveProposalInput {
  today: string;
  todayWorkout: AdaptiveWorkout | null;
  weekWorkouts: AdaptiveWorkout[];
  completedRides: RideRecord[];
  checkin: DailyCheckin | null;
  profile: AdaptiveProfile | null;
}

/**
 * Generates a single, actionable workout adjustment proposal for today based on
 * daily check-in, available time, recent rides, and optional cycle symptoms.
 * Returns null if today is already completed, is a rest day, or no change is needed.
 */
export function generateAdaptiveProposal(
  input: GenerateAdaptiveProposalInput,
): ProposedWorkoutChange | null {
  const { today, todayWorkout, completedRides, checkin, profile } = input;
  if (!todayWorkout || todayWorkout.type === 'rest') return null;

  // Never propose changes to an already-completed workout
  if (completedRides.some(r => r.workoutId === todayWorkout.id)) return null;

  const readiness = evaluateReadiness(checkin, completedRides, profile);

  // 1. Hard illness / pain safeguard → full rest
  if (readiness.status === 'rest_required') {
    return {
      id: makeProposalId('safeguard', today),
      action: 'replace_with_rest',
      targetDate: today,
      newType: 'rest',
      newDurationMins: 0,
      title: 'Switch today to a Rest Day',
      reason: readiness.reasons.join(' '),
      safetyNotice: readiness.safetyNotice,
      createdAt: Date.now(),
      status: 'pending',
      source: 'checkin',
    };
  }

  // 2. Low readiness / recovery needed → replace with recovery ride (or shorten recovery)
  if (readiness.status === 'recover') {
    if (todayWorkout.type === 'recovery') {
      // Already a recovery ride; offer rest if mild illness or very low score
      if (checkin?.healthFlag === 'mild_illness' || readiness.score <= 25) {
        return {
          id: makeProposalId('recover', today),
          action: 'replace_with_rest',
          targetDate: today,
          newType: 'rest',
          newDurationMins: 0,
          title: 'Take a Full Rest Day today',
          reason: readiness.reasons.join(' '),
          safetyNotice: readiness.safetyNotice,
          createdAt: Date.now(),
          status: 'pending',
          source: 'checkin',
        };
      }
      return null;
    }

    const cappedDur = checkin?.availableMins
      ? Math.max(20, Math.min(35, checkin.availableMins))
      : Math.min(30, todayWorkout.durationMins);

    return {
      id: makeProposalId('recover', today),
      action: 'replace_with_recovery',
      targetDate: today,
      newType: 'recovery',
      newDurationMins: cappedDur,
      title: `Switch today to a ${cappedDur} min Recovery Ride`,
      reason: readiness.reasons.join(' '),
      safetyNotice: readiness.safetyNotice,
      createdAt: Date.now(),
      status: 'pending',
      source: 'checkin',
    };
  }

  // 3. Time constraint (availableMins < planned duration)
  if (
    checkin?.availableMins !== undefined &&
    checkin.availableMins > 0 &&
    checkin.availableMins < todayWorkout.durationMins
  ) {
    const targetMins = checkin.availableMins;
    // If very short window (<= 25 min), switch to a short recovery spin instead of cramming intervals
    if (targetMins <= 25) {
      return {
        id: makeProposalId('time', today),
        action: 'replace_with_recovery',
        targetDate: today,
        newType: 'recovery',
        newDurationMins: Math.max(20, targetMins),
        title: `Switch today to a ${Math.max(20, targetMins)} min Recovery Ride`,
        reason: `You have ${targetMins} min available today — an easy spin fits cleanly without forcing rushed intervals.`,
        createdAt: Date.now(),
        status: 'pending',
        source: 'checkin',
      };
    }

    // If caution + short time on a hard workout, step down intensity AND shorten
    if (readiness.status === 'caution' && isHardWorkoutType(todayWorkout.type)) {
      const easier = stepDownIntensity(todayWorkout.type);
      const safeDur = Math.max(minDurationForType(easier), Math.min(targetMins, todayWorkout.durationMins));
      return {
        id: makeProposalId('adapt', today),
        action: 'reduce_intensity',
        targetDate: today,
        newType: easier,
        newDurationMins: safeDur,
        title: `Ease today to ${safeDur} min ${capitalise(easier)}`,
        reason: `${readiness.reasons.join(' ')} Also trimmed to fit your ${targetMins} min window.`.trim(),
        createdAt: Date.now(),
        status: 'pending',
        source: 'checkin',
      };
    }

    // Standard shorten (if targetMins is below the hard session's minimum, step down to endurance)
    const minForType = minDurationForType(todayWorkout.type);
    if (targetMins < minForType) {
      const easier: WorkoutType = targetMins >= 30 ? 'endurance' : 'recovery';
      return {
        id: makeProposalId('time', today),
        action: 'reduce_intensity',
        targetDate: today,
        newType: easier,
        newDurationMins: Math.max(minDurationForType(easier), targetMins),
        title: `Adapt today to ${targetMins} min ${capitalise(easier)}`,
        reason: `You have ${targetMins} min available (planned ${todayWorkout.durationMins} min). Switching to ${easier} keeps the session effective without rushing the warm-up.`,
        createdAt: Date.now(),
        status: 'pending',
        source: 'checkin',
      };
    }

    return {
      id: makeProposalId('shorten', today),
      action: 'shorten',
      targetDate: today,
      newType: todayWorkout.type,
      newDurationMins: targetMins,
      title: `Shorten today's ride to ${targetMins} min`,
      reason: `Adjusted from ${todayWorkout.durationMins} min to fit your ${targetMins} min window today.`,
      createdAt: Date.now(),
      status: 'pending',
      source: 'checkin',
    };
  }

  // 4. Moderate caution on a hard workout → step down one intensity tier
  if (readiness.status === 'caution' && isHardWorkoutType(todayWorkout.type)) {
    const easier = stepDownIntensity(todayWorkout.type);
    const dur = Math.min(todayWorkout.durationMins, 60);
    return {
      id: makeProposalId('ease', today),
      action: 'reduce_intensity',
      targetDate: today,
      newType: easier,
      newDurationMins: Math.max(minDurationForType(easier), dur),
      title: `Reduce intensity to ${capitalise(easier)} today`,
      reason: readiness.reasons.join(' '),
      createdAt: Date.now(),
      status: 'pending',
      source: 'checkin',
    };
  }

  return null;
}

/**
 * Generates an intelligent future-session adjustment proposal after a rider logs
 * a completed ride with pain, exhaustion, very high RPE (≥ 9), or cumulative fatigue.
 * Never alters completed rides and never increases load on other days.
 */
export function generatePostRideProposal(input: {
  today: string;
  completedRide: RideRecord;
  upcomingWorkouts: AdaptiveWorkout[];
  completedRides: RideRecord[];
  profile: AdaptiveProfile | null;
}): ProposedWorkoutChange | null {
  const { today, completedRide, upcomingWorkouts, completedRides } = input;
  const completedIds = new Set(completedRides.map(r => r.workoutId));

  // Only look at future, uncompleted, non-rest sessions in the next 3 days
  const futureSessions = upcomingWorkouts
    .filter(w => w.date > today && !completedIds.has(w.id) && w.type !== 'rest')
    .sort((a, b) => a.date.localeCompare(b.date));

  if (futureSessions.length === 0) return null;

  const nextSession = futureSessions[0];
  const nextHard = futureSessions.find(w => isHardWorkoutType(w.type));

  // 1. Pain reported → propose rest on the very next scheduled ride
  if (completedRide.structuredFeeling === 'pain') {
    return {
      id: makeProposalId('post-pain', nextSession.date),
      action: 'replace_with_rest',
      targetDate: nextSession.date,
      newType: 'rest',
      newDurationMins: 0,
      title: `Switch ${nextSession.date} to a Rest Day`,
      reason: 'You reported pain or discomfort on your ride today — protecting your next session helps prevent injury.',
      safetyNotice:
        'Do not push through unexplained pain. If discomfort persists, consult a sports physiotherapist or doctor.',
      createdAt: Date.now(),
      status: 'pending',
      source: 'post_ride',
    };
  }

  // 2. Exhausted or RPE >= 9 or cumulative fatigue → dial back the next hard session
  const fatiguePattern = detectFatiguePattern(completedRides);
  const acuteHeavy =
    completedRide.structuredFeeling === 'exhausted' ||
    (completedRide.rpe !== undefined && completedRide.rpe >= 9);

  if ((acuteHeavy || fatiguePattern.fatigued) && nextHard) {
    const easier =
      completedRide.structuredFeeling === 'exhausted'
        ? 'recovery'
        : stepDownIntensity(nextHard.type);
    const dur =
      easier === 'recovery'
        ? Math.min(35, nextHard.durationMins)
        : Math.min(nextHard.durationMins, 60);

    const reason = fatiguePattern.fatigued
      ? `${fatiguePattern.reason} Easing ${nextHard.date} protects recovery without adding extra load later in the week.`
      : `Today's ride was very demanding (${
          completedRide.rpe ? `RPE ${completedRide.rpe}/10` : 'exhausted'
        }). Stepping ${nextHard.date} down keeps your week sustainable.`;

    return {
      id: makeProposalId('post-fatigue', nextHard.date),
      action: easier === 'recovery' ? 'replace_with_recovery' : 'reduce_intensity',
      targetDate: nextHard.date,
      newType: easier,
      newDurationMins: Math.max(minDurationForType(easier), dur),
      title:
        easier === 'recovery'
          ? `Change ${nextHard.date} to a ${dur} min Recovery Ride`
          : `Ease ${nextHard.date} to ${capitalise(easier)}`,
      reason,
      createdAt: Date.now(),
      status: 'pending',
      source: 'post_ride',
    };
  }

  return null;
}

// ── Coach message intent → structured proposal (offline & validation) ─────

const DAY_NAMES = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

function findTargetDateForDayName(
  weekWorkouts: AdaptiveWorkout[],
  today: string,
  dayName: string,
): string | null {
  const targetDow = DAY_NAMES.indexOf(dayName.toLowerCase());
  if (targetDow === -1) return null;
  const match = weekWorkouts.find(w => {
    if (w.date <= today) return false;
    const d = new Date(w.date + 'T00:00:00');
    return d.getDay() === targetDow;
  });
  return match?.date ?? null;
}

/**
 * Detects an explicit workout-change request in a rider's chat message and
 * returns a safe, confirmable ProposedWorkoutChange (or null if none applies).
 * Used by the local offline coach fallback and as a guard for LLM responses.
 */
export function detectCoachProposalFromMessage(input: {
  message: string;
  today: string;
  todayWorkout: AdaptiveWorkout | null;
  weekWorkouts: AdaptiveWorkout[];
  completedRides: RideRecord[];
}): ProposedWorkoutChange | null {
  const { message, today, todayWorkout, weekWorkouts, completedRides } = input;
  const m = message.toLowerCase();
  const completedIds = new Set(completedRides.map(r => r.workoutId));

  const canModifyToday =
    todayWorkout !== null &&
    todayWorkout.type !== 'rest' &&
    !completedIds.has(todayWorkout.id);

  // 1. Fever / illness / injury safeguard
  if (/\b(fever|flu|sick|illness|unwell|injured|injury|sharp pain|knee pain|chest pain)\b/.test(m)) {
    if (!canModifyToday || !todayWorkout) return null;
    return {
      id: makeProposalId('coach-safe', today),
      action: 'replace_with_rest',
      targetDate: today,
      newType: 'rest',
      newDurationMins: 0,
      title: 'Switch today to a Rest Day',
      reason: 'Prioritising rest while you deal with illness or pain protects long-term consistency.',
      safetyNotice:
        'Do not train through fever, systemic illness, or sharp pain. Seek medical advice if symptoms persist.',
      createdAt: Date.now(),
      status: 'pending',
      source: 'coach',
    };
  }

  // 2. Reschedule / move / swap today's ride
  if (/\b(move|reschedule|swap|push|shift)\b/.test(m) && canModifyToday && todayWorkout) {
    let swapDate: string | null = null;
    if (/\btomorrow\b/.test(m)) {
      const next = weekWorkouts.find(w => w.date > today && !completedIds.has(w.id));
      swapDate = next?.date ?? null;
    } else {
      for (const day of DAY_NAMES) {
        if (m.includes(day)) {
          swapDate = findTargetDateForDayName(weekWorkouts, today, day);
          if (swapDate && !completedIds.has(weekWorkouts.find(w => w.date === swapDate)?.id ?? '')) {
            break;
          }
          swapDate = null;
        }
      }
    }
    // Fallback: pick the next upcoming rest day this week
    if (!swapDate) {
      const nextRest = weekWorkouts.find(
        w => w.date > today && w.type === 'rest' && !completedIds.has(w.id),
      );
      swapDate = nextRest?.date ?? null;
    }
    if (swapDate) {
      return {
        id: makeProposalId('coach-swap', today),
        action: 'reschedule',
        targetDate: today,
        swapWithDate: swapDate,
        title: `Move today's ride to ${swapDate}`,
        reason: `Swaps today's ${todayWorkout.title} with ${swapDate} without adding extra weekly training load.`,
        createdAt: Date.now(),
        status: 'pending',
        source: 'coach',
      };
    }
  }

  // 3. Shorten / time constraint ("only have 30 mins", "shorten to 40 min")
  const minsMatch = m.match(/\b(\d{2,3})\s*(?:min|mins|minutes|m)\b/);
  if (
    canModifyToday &&
    todayWorkout &&
    (minsMatch || /\b(shorten|shorter|short on time|less time|busy today|quick ride)\b/.test(m))
  ) {
    const requested = minsMatch ? parseInt(minsMatch[1], 10) : Math.round(todayWorkout.durationMins * 0.7);
    const clamped = Math.max(20, Math.min(requested, todayWorkout.durationMins - 5));
    if (clamped < todayWorkout.durationMins) {
      const minForType = minDurationForType(todayWorkout.type);
      if (clamped <= 25) {
        return {
          id: makeProposalId('coach-short', today),
          action: 'replace_with_recovery',
          targetDate: today,
          newType: 'recovery',
          newDurationMins: clamped,
          title: `Switch today to a ${clamped} min Recovery Ride`,
          reason: `Fits your ${clamped} min window cleanly without rushing intervals.`,
          createdAt: Date.now(),
          status: 'pending',
          source: 'coach',
        };
      }
      if (clamped < minForType) {
        return {
          id: makeProposalId('coach-short', today),
          action: 'reduce_intensity',
          targetDate: today,
          newType: 'endurance',
          newDurationMins: Math.max(30, clamped),
          title: `Adapt today to ${Math.max(30, clamped)} min Endurance`,
          reason: `Trimmed from ${todayWorkout.durationMins} min to fit your ${clamped} min window.`,
          createdAt: Date.now(),
          status: 'pending',
          source: 'coach',
        };
      }
      return {
        id: makeProposalId('coach-short', today),
        action: 'shorten',
        targetDate: today,
        newType: todayWorkout.type,
        newDurationMins: clamped,
        title: `Shorten today's ride to ${clamped} min`,
        reason: `Reduces duration from ${todayWorkout.durationMins} min to ${clamped} min while keeping the core stimulus.`,
        createdAt: Date.now(),
        status: 'pending',
        source: 'coach',
      };
    }
  }

  // 4. Replace with recovery ride
  if (
    canModifyToday &&
    todayWorkout &&
    todayWorkout.type !== 'recovery' &&
    /\b(recovery ride|easy spin|too tired|exhausted|knackered|wiped out|drained)\b/.test(m)
  ) {
    const dur = Math.min(30, todayWorkout.durationMins);
    return {
      id: makeProposalId('coach-rec', today),
      action: 'replace_with_recovery',
      targetDate: today,
      newType: 'recovery',
      newDurationMins: dur,
      title: `Replace today with a ${dur} min Recovery Ride`,
      reason: 'Swapping to Zone 1 recovery lets you spin your legs without digging deeper into fatigue.',
      createdAt: Date.now(),
      status: 'pending',
      source: 'coach',
    };
  }

  // 5. Reduce intensity
  if (
    canModifyToday &&
    todayWorkout &&
    isHardWorkoutType(todayWorkout.type) &&
    /\b(easier|reduce intensity|lower intensity|dial back|tone down|heavy legs|fatigued|tired|cramps)\b/.test(m)
  ) {
    const easier = stepDownIntensity(todayWorkout.type);
    const dur = Math.max(minDurationForType(easier), Math.min(todayWorkout.durationMins, 60));
    return {
      id: makeProposalId('coach-ease', today),
      action: 'reduce_intensity',
      targetDate: today,
      newType: easier,
      newDurationMins: dur,
      title: `Reduce intensity to ${capitalise(easier)} today`,
      reason: `Steps down from ${todayWorkout.type} to ${easier} so you stay consistent without overloading recovery.`,
      createdAt: Date.now(),
      status: 'pending',
      source: 'coach',
    };
  }

  return null;
}

// ── Non-destructive proposal application ──────────────────────────────────

export type BuildWorkoutFn<T extends AdaptiveWorkout> = (
  date: string,
  type: WorkoutType,
  ftp: number,
  durationMins: number,
  goal: string,
) => T;

export interface ApplyProposalResult<T extends AdaptiveWorkout> {
  applied: boolean;
  workouts: T[];
  error?: string;
}

/**
 * Applies a rider-confirmed workout proposal to the workout list.
 *
 * Strict invariants:
 *  - Never modifies any completed workout (protects historical training records).
 *  - Never modifies workouts strictly before `today` (if `today` is provided).
 *  - Never increases TSS for shorten / reduce_intensity / replace_with_recovery / replace_with_rest.
 *  - For reschedule, swaps targetDate and swapWithDate without altering total weekly load.
 */
export function applyProposedChange<T extends AdaptiveWorkout>(input: {
  workouts: T[];
  completedRides: RideRecord[];
  proposal: ProposedWorkoutChange;
  ftp: number;
  goal: string;
  today?: string;
  buildWorkout: BuildWorkoutFn<T>;
}): ApplyProposalResult<T> {
  const { workouts, completedRides, proposal, ftp, goal, today, buildWorkout } = input;
  const completedIds = new Set(completedRides.map(r => r.workoutId));

  const targetIdx = workouts.findIndex(w => w.date === proposal.targetDate);
  if (targetIdx === -1) {
    return { applied: false, workouts, error: 'Target workout not found.' };
  }

  const target = workouts[targetIdx];

  // Guard: never alter completed rides or past dates
  if (completedIds.has(target.id)) {
    return { applied: false, workouts, error: 'Cannot modify a completed workout.' };
  }
  if (today && target.date < today) {
    return { applied: false, workouts, error: 'Cannot modify a past workout.' };
  }

  const next = [...workouts];

  if (proposal.action === 'reschedule') {
    if (!proposal.swapWithDate || proposal.swapWithDate === proposal.targetDate) {
      return { applied: false, workouts, error: 'Invalid reschedule target date.' };
    }
    if (today && proposal.swapWithDate < today) {
      return { applied: false, workouts, error: 'Cannot reschedule onto a past date.' };
    }
    const swapIdx = workouts.findIndex(w => w.date === proposal.swapWithDate);
    if (swapIdx === -1) {
      return { applied: false, workouts, error: 'Reschedule destination date not in plan.' };
    }
    const swapTarget = workouts[swapIdx];
    if (completedIds.has(swapTarget.id)) {
      return { applied: false, workouts, error: 'Cannot swap with a completed workout.' };
    }

    // Swap session types and durations cleanly while preserving each slot's date
    next[targetIdx] = buildWorkout(target.date, swapTarget.type, ftp, swapTarget.durationMins, goal);
    next[swapIdx]   = buildWorkout(swapTarget.date, target.type, ftp, target.durationMins, goal);
    return { applied: true, workouts: next };
  }

  let newType: WorkoutType = proposal.newType ?? target.type;
  let newDuration = proposal.newDurationMins ?? target.durationMins;

  if (proposal.action === 'replace_with_rest') {
    newType = 'rest';
    newDuration = 0;
  } else if (proposal.action === 'replace_with_recovery') {
    newType = 'recovery';
    newDuration = Math.max(20, Math.min(newDuration || 30, Math.min(45, target.durationMins || 30)));
  } else if (proposal.action === 'reduce_intensity') {
    newType = proposal.newType ?? stepDownIntensity(target.type);
    newDuration = Math.max(
      minDurationForType(newType),
      Math.min(newDuration, target.durationMins),
    );
  } else if (proposal.action === 'shorten') {
    newType = target.type;
    newDuration = Math.max(
      minDurationForType(target.type),
      Math.min(newDuration, target.durationMins),
    );
  }

  const rebuilt = buildWorkout(target.date, newType, ftp, newDuration, goal);

  // Safety invariant: adaptive reductions must never increase TSS above the original session
  if (rebuilt.tss > target.tss && target.type !== 'rest') {
    const safeType = stepDownIntensity(target.type);
    const safeDur = Math.max(minDurationForType(safeType), Math.min(newDuration, target.durationMins));
    next[targetIdx] = buildWorkout(target.date, safeType, ftp, safeDur, goal);
  } else {
    next[targetIdx] = rebuilt;
  }

  return { applied: true, workouts: next };
}

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
