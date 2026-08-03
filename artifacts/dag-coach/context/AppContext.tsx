import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ── Types ─────────────────────────────────────────────────────────────────

export interface RiderProfile {
  id: string;
  name: string;
  age: string;
  sex: string;
  weight: string;
  weightUnit: 'kg' | 'lbs';
  ftp: string;
  // Training background
  trainingBackground: string;
  // Goals
  goal: string;
  targetEvent: string;
  // Your life
  weeklyHours: string;
  daysAvailable: string[];
  workPattern: string;
  familyResponsibilities: string;
  bestTimeOfDay: string;
  interruptionFrequency: string;
  // Preferences
  indoorOnly: boolean;
  zwiftUser: boolean;
  // Wellbeing (all optional / private)
  wellbeingToday?: string;
  cyclingPurpose?: string;
  // Menstrual-cycle support (optional, private)
  cycleAwareCoaching?: boolean;
  cyclePhase?: string;
  cycleSymptoms?: string[];
}

export interface WorkoutInterval {
  label: string;
  durationMins: number;
  wattsMin: number;
  wattsMax: number;
  cadenceMin: number;
  cadenceMax: number;
  isRecovery: boolean;
  description: string;
}

export type WorkoutType = 'endurance' | 'tempo' | 'threshold' | 'vo2max' | 'recovery' | 'rest';

export interface Workout {
  id: string;
  date: string;
  title: string;
  type: WorkoutType;
  durationMins: number;
  tss: number;
  coachNotes: string;
  warmup: WorkoutInterval;
  intervals: WorkoutInterval[];
  cooldown: WorkoutInterval;
  nutritionNotes: string;
  estimatedIF: number;
}

export interface CompletedRide {
  workoutId: string;
  date: string;
  feeling: string;
  notes: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'coach';
  content: string;
  timestamp: number;
}

interface AppContextType {
  isLoading: boolean;
  isLoggedIn: boolean;
  email: string;
  profile: RiderProfile | null;
  workouts: Workout[];
  completedRides: CompletedRide[];
  chatMessages: ChatMessage[];
  login: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  saveProfile: (profile: RiderProfile) => Promise<void>;
  completeRide: (workoutId: string, feeling: string, notes: string) => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
  isRideCompleted: (workoutId: string) => boolean;
  getWorkoutForDate: (date: string) => Workout | undefined;
}

const AppContext = createContext<AppContextType | null>(null);

// ── Zone helpers ──────────────────────────────────────────────────────────

function mkInterval(
  label: string,
  durationMins: number,
  ftp: number,
  pMin: number,
  pMax: number,
  cadMin: number,
  cadMax: number,
  isRecovery: boolean,
  description: string
): WorkoutInterval {
  return {
    label,
    durationMins,
    wattsMin: Math.round(ftp * pMin),
    wattsMax: Math.round(ftp * pMax),
    cadenceMin: cadMin,
    cadenceMax: cadMax,
    isRecovery,
    description,
  };
}

function tss(mins: number, IF: number): number {
  return Math.round((mins / 60) * IF * IF * 100);
}

// ── Goal configuration ────────────────────────────────────────────────────
// Each entry drives session selection, duration scaling, zone gentleness,
// and per-session coaching purpose for a specific rider goal.

interface GoalConfig {
  label: string;
  /** Ordered session priority — first N used when rider has N training days */
  template: WorkoutType[];
  /** Multiply average session minutes by this (on top of per-type scaling) */
  durationScale: number;
  /** Use lower zone ranges for endurance/recovery (fat-burn / gentle load) */
  gentle: boolean;
  /** Goal-specific coaching note for each session type (the "why") */
  purpose: Partial<Record<WorkoutType, string>>;
}

export const GOAL_CONFIG: Record<string, GoalConfig> = {
  wellbeing: {
    label: 'Mental wellbeing',
    template: ['endurance', 'endurance', 'recovery', 'endurance', 'recovery', 'rest', 'rest'],
    durationScale: 0.85,
    gentle: true,
    purpose: {
      endurance: 'This ride is yours — not your data. Let your mind settle, enjoy the movement, and finish feeling better than you started. Effort is irrelevant. Enjoyment is the target.',
      recovery:  'Gentle movement without any pressure. This session keeps the habit alive on the days when motivation is low. Twenty minutes on the bike beats zero — no guilt, no goals.',
      rest:      'A real day off. Rest is the plan working, not the plan failing. Use the time however you need most.',
    },
  },
  fitness: {
    label: 'General fitness',
    template: ['endurance', 'tempo', 'recovery', 'endurance', 'threshold', 'endurance', 'recovery'],
    durationScale: 1.0,
    gentle: false,
    purpose: {
      endurance:  'Building your aerobic base — the foundation everything else stands on. Stay in Zone 2 and let the adaptations compound over weeks, not sessions.',
      tempo:      'Bridging your base fitness into real-world speed. Tempo raises your sustainable power and is where fitness starts to feel noticeable in everyday riding.',
      threshold:  'The primary driver of fitness improvement. Threshold work directly raises your FTP — the single most useful measure of cycling fitness. The discomfort here is the adaptation signal.',
      recovery:   'Your body rebuilds during rest, not training. This easy spin clears metabolic waste and primes your legs for the next quality session.',
    },
  },
  weightloss: {
    label: 'Weight loss',
    template: ['endurance', 'endurance', 'recovery', 'endurance', 'tempo', 'endurance', 'recovery'],
    durationScale: 1.2,
    gentle: true,
    purpose: {
      endurance: 'At Zone 2 intensity, fat is your primary fuel source. Going harder switches your body to burning carbohydrate instead — so the easy pace is deliberately the right pace. Longer and more often beats harder.',
      tempo:     'A weekly dose of higher intensity lifts your metabolic rate for hours after you stop, and preserves muscle during a calorie deficit. One tempo session per week is the right balance — more would be counterproductive.',
      recovery:  'High training load without adequate recovery raises cortisol — a genuine barrier to body composition change. This gentle session keeps your body responsive to training without adding stress.',
    },
  },
  faster: {
    label: 'Get faster',
    // Two primary hard sessions (threshold + vo2max) with endurance base support.
    // Keeping tempo at position 6 ensures it only appears for 6–7 day riders,
    // making the 5-day plan distinct from race (which has 3 hard sessions at 5 days).
    template: ['threshold', 'vo2max', 'endurance', 'endurance', 'recovery', 'tempo', 'recovery'],
    durationScale: 1.0,
    gentle: false,
    purpose: {
      threshold: 'Your FTP is the number that determines your speed on every ride. This session is the single most important driver of FTP improvement. Hold the power through the discomfort — that is exactly where the adaptation is happening.',
      vo2max:    'Raising your ceiling — the maximum sustainable power your aerobic system can produce. A higher VO2max makes everything below it feel easier, and gives you the capacity to accelerate when it matters.',
      tempo:     'Connecting your endurance base to race-level speed. Tempo builds the capacity to hold hard efforts over climbs and in groups — the range between comfortable and as hard as you can go.',
      endurance: 'Even riders chasing speed need Zone 2. It builds the aerobic engine that lets you recover between hard sessions and absorb a high training load without breaking down.',
      recovery:  'Hard training only works when recovery keeps pace with it. Skip these sessions and the hard sessions stop producing gains. This is not optional.',
    },
  },
  sportive: {
    label: 'First sportive',
    template: ['endurance', 'tempo', 'recovery', 'endurance', 'endurance', 'tempo', 'recovery'],
    durationScale: 1.15,
    gentle: false,
    purpose: {
      endurance: 'Sportives are won in training, not on the day. Every kilometre you put in now is a kilometre your legs already know on event day. Build confidence through accumulated distance and time in the saddle.',
      tempo:     'On sportive day there will be climbs and moments where the group surges. Tempo teaches you to hold effort when it gets uncomfortable — the exact skill that determines whether you arrive at the finish feeling strong or broken.',
      recovery:  'Long events demand recovery between sessions, just as they demand recovery between climbs. Take this as seriously as the hard sessions — your finish time depends on it.',
    },
  },
  race: {
    label: 'Race preparation',
    template: ['threshold', 'vo2max', 'tempo', 'endurance', 'recovery', 'endurance', 'recovery'],
    durationScale: 1.0,
    gentle: false,
    purpose: {
      threshold: 'Race-specific intensity. Breakaways, climbs, chases, and sprint finishes all happen at or above threshold. This session trains the power and the mental resilience to hold it when the race demands it.',
      vo2max:    'Races repeatedly spike into Zone 5. This session trains your ceiling and your ability to recover from those efforts fast enough to repeat them when the race demands another one.',
      tempo:     'Race pacing. The capacity to hold 76–88% FTP for sustained periods separates the riders who stay in the group from those who get dropped on the climbs. Train the pace you will race at.',
      endurance: 'Even serious racers spend 70–80% of training time in Zone 2. This session builds the aerobic engine that makes the hard sessions possible and keeps you healthy across a full racing season.',
      recovery:  'Deliberate recovery is what separates sustainable high performance from burnout. Protecting your recovery days is as strategically important as executing the interval sessions.',
    },
  },
  return: {
    label: 'Return after injury or time away',
    template: ['recovery', 'endurance', 'recovery', 'endurance', 'rest', 'endurance', 'recovery'],
    durationScale: 0.7,
    gentle: true,
    purpose: {
      recovery:  'Your connective tissue — tendons, ligaments, cartilage — adapts far more slowly than your cardiovascular system. You will feel ready before your body truly is. These gentle sessions protect what matters most: staying on the bike long enough to rebuild.',
      endurance: 'Building back with patience and intention. The goal right now is not load — it is consistency. A short, comfortable ride today is worth more than a session that sets you back another week.',
      rest:      'Rest is not passive — it is where adaptation happens. After time away, your body needs more of it than it used to. You are not behind. You are rebuilding.',
    },
  },
};

// ── Workout builders ──────────────────────────────────────────────────────
// Durations validated before building — no interval can be ≤ 0.
// Each case pulls goal-specific coaching purpose from GOAL_CONFIG.

function buildWorkout(
  date: string,
  type: WorkoutType,
  ftp: number,
  rawDur: number,
  goal: string = 'fitness',
): Workout {
  const id = `${date}-${type}`;
  const empty = mkInterval('–', 0, ftp, 0, 0, 80, 90, false, '');
  const cfg = GOAL_CONFIG[goal] ?? GOAL_CONFIG['fitness'];
  const isGentle = cfg.gentle;

  if (type === 'rest') {
    return {
      id, date, title: 'Rest Day', type, durationMins: 0, tss: 0,
      coachNotes: cfg.purpose.rest ??
        'Full rest day. Light walking is fine. Your body adapts during recovery — not during the ride.',
      warmup: empty, intervals: [], cooldown: empty,
      nutritionNotes: 'Normal meals. Prioritise protein to support muscle repair.',
      estimatedIF: 0,
    };
  }

  switch (type) {
    case 'recovery': {
      // 5 warmup + block + 10 cooldown. Total ≥ 20 min, ≤ 45 min.
      const dur = Math.max(20, Math.min(rawDur, 45));
      const block = Math.max(5, dur - 15);
      const IF = 0.50;
      return {
        id, date, title: 'Recovery Ride', type,
        durationMins: dur, tss: tss(dur, IF), estimatedIF: IF,
        coachNotes: cfg.purpose.recovery ??
          'Genuinely easy — lower than you think you need. This clears fatigue and primes you for the next session.',
        warmup:    mkInterval('Easy Start',     5,     ftp, 0.42, 0.52, 80, 90, false, 'Very easy spin to get the legs turning'),
        intervals: [mkInterval('Recovery Block', block, ftp, 0.40, 0.55, 80, 95, false, 'Zone 1 only. If heart rate rises, ease off.')],
        cooldown:  mkInterval('Wind Down',      10,    ftp, 0.38, 0.48, 75, 85, false, 'Slower than the rest of the ride'),
        nutritionNotes: 'Light snack 60 min before. Water only for rides under 45 min.',
      };
    }

    case 'endurance': {
      // 10 warmup + main block + 10 cooldown. Total ≥ 30 min.
      // Gentle goals use Zone 1–2 (lower IF + narrower power band).
      const dur = Math.max(30, rawDur);
      const block = Math.max(10, dur - 20);
      const IF   = isGentle ? 0.62 : 0.65;
      const pLo  = isGentle ? 0.50 : 0.56;
      const pHi  = isGentle ? 0.68 : 0.75;
      const blockNote = isGentle
        ? 'Steady Zone 1–2. Fully conversational. If in doubt, go easier.'
        : 'Steady Zone 2. You should be able to hold a full conversation.';
      return {
        id, date, title: 'Endurance Ride', type,
        durationMins: dur, tss: tss(dur, IF), estimatedIF: IF,
        coachNotes: cfg.purpose.endurance ??
          'Zone 2 is the foundation of fitness. Keep it easy — resist the urge to push.',
        warmup:    mkInterval('Warm Up',         10,    ftp, 0.44, 0.55, 85, 95, false, 'Easy spin, gradually build'),
        intervals: [mkInterval('Endurance Block', block, ftp, pLo,  pHi,  85, 95, false, blockNote)],
        cooldown:  mkInterval('Cool Down',       10,    ftp, 0.44, 0.55, 80, 90, false, 'Spin easy, no effort'),
        nutritionNotes: isGentle
          ? 'Water only under 60 min. Light snack before longer rides.'
          : 'Hydrate every 15 min. Rides over 90 min: 30–60 g carbs/hour.',
      };
    }

    case 'tempo': {
      // 15 warmup + 3 blocks + 2×5 recovery + 10 cooldown. Min total: 45 min.
      const dur = Math.max(45, rawDur);
      const block = Math.max(5, Math.floor((dur - 35) / 3));
      const IF = 0.83;
      return {
        id, date, title: 'Tempo Ride', type,
        durationMins: dur, tss: tss(dur, IF), estimatedIF: IF,
        coachNotes: cfg.purpose.tempo ??
          'Comfortably hard. Short sentences only. Find a steady rhythm and hold it.',
        warmup: mkInterval('Warm Up', 15, ftp, 0.44, 0.55, 85, 95, false, 'Easy spin with 3×30 s pickups at the end'),
        intervals: [
          mkInterval('Tempo Block 1', block, ftp, 0.76, 0.90, 85, 95, false, 'Zone 3 — find your rhythm and settle'),
          mkInterval('Recovery',      5,     ftp, 0.44, 0.55, 85, 95, true,  'Easy spin, let breathing settle'),
          mkInterval('Tempo Block 2', block, ftp, 0.76, 0.90, 85, 95, false, 'Match Block 1 exactly — same power, same cadence'),
          mkInterval('Recovery',      5,     ftp, 0.44, 0.55, 85, 95, true,  'Easy spin'),
          mkInterval('Tempo Block 3', block, ftp, 0.76, 0.90, 85, 95, false, 'Finish strong — you should be empty at the end'),
        ],
        cooldown: mkInterval('Cool Down', 10, ftp, 0.44, 0.55, 80, 90, false, 'Easy spin'),
        nutritionNotes: '20–30 g carbs 30 min before. 30–60 g/hr during. Recovery meal within 45 min after.',
      };
    }

    case 'threshold': {
      // 15 warmup + N×10 min + (N-1)×5 recovery + 10 cooldown.
      // 2 reps = 50 min min; 3 reps = 65 min min.
      const dur = Math.max(50, rawDur);
      const reps = dur >= 65 ? 3 : 2;
      const IF = 0.96;
      const ints: WorkoutInterval[] = [];
      for (let i = 0; i < reps; i++) {
        ints.push(mkInterval(
          `Threshold ${i + 1}`, 10, ftp, 0.91, 1.05, 85, 95, false,
          i === 0         ? 'Zone 4 — right at your limit. Find the edge and stay there.' :
          i === reps - 1  ? 'Last one — give absolutely everything you have left.' :
                            'Match interval 1. Same power. Same cadence.',
        ));
        if (i < reps - 1)
          ints.push(mkInterval('Recovery', 5, ftp, 0.44, 0.55, 85, 95, true, 'Genuine recovery — do not cut this short'));
      }
      return {
        id, date, title: 'Threshold Intervals', type,
        durationMins: dur, tss: tss(dur, IF), estimatedIF: IF,
        coachNotes: cfg.purpose.threshold ??
          'The key session. Hold the power when it gets uncomfortable — that is exactly where the gains are.',
        warmup:   mkInterval('Warm Up',   15, ftp, 0.44, 0.55, 85, 95, false, 'Easy spin with 3×1 min at threshold effort to prime the system'),
        intervals: ints,
        cooldown: mkInterval('Cool Down', 10, ftp, 0.44, 0.55, 80, 90, false, 'Easy spin — flush the legs'),
        nutritionNotes: 'Proper meal 2–3 h before. 60 g carbs/hr during. Full recovery meal within 45 min after.',
      };
    }

    case 'vo2max': {
      // 20 warmup + N×(4 on + 4 off) + 10 cooldown.
      // 4 reps = 62 min min; 5 reps = 70 min min.
      const dur = Math.max(62, rawDur);
      const reps = dur >= 70 ? 5 : 4;
      const IF = 1.10;
      const ints: WorkoutInterval[] = [];
      for (let i = 0; i < reps; i++) {
        ints.push(mkInterval(
          `VO2 Interval ${i + 1}`, 4, ftp, 1.06, 1.20, 90, 110, false,
          i === reps - 1 ? 'Last one — empty the tank completely.' : 'Zone 5 — as hard as you can sustain for 4 minutes.',
        ));
        ints.push(mkInterval('Full Recovery', 4, ftp, 0.44, 0.55, 80, 90, true, 'Complete rest between efforts. The recovery IS part of the session.'));
      }
      return {
        id, date, title: 'VO2max Intervals', type,
        durationMins: dur, tss: tss(dur, IF), estimatedIF: IF,
        coachNotes: cfg.purpose.vo2max ??
          'Short, brutal, and worth every second. Rest fully between efforts — the recovery enables the next interval.',
        warmup:   mkInterval('Warm Up',   20, ftp, 0.44, 0.55, 90, 100, false, 'Build gradually with 3×1 min Zone 5 at the end to prime the engine'),
        intervals: ints,
        cooldown: mkInterval('Cool Down', 10, ftp, 0.44, 0.55, 80, 90, false, 'Easy spin — you earned it'),
        nutritionNotes: 'Digestible carbs 1–2 h before. Optional caffeine 45 min before. Recovery meal immediately after.',
      };
    }

    default:
      return buildWorkout(date, 'endurance', ftp, rawDur, goal);
  }
}

// ── Plan generation ───────────────────────────────────────────────────────

const DAY_MAP: Record<string, number> = {
  Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4,
  Friday: 5, Saturday: 6, Sunday: 0,
};

// Mon-first sort helper: treat Sunday(0) as 7 so it comes last
function monFirst(d: number) { return d === 0 ? 7 : d; }

function getMondayOfWeek(d: Date): Date {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  const day = r.getDay();
  r.setDate(r.getDate() - (day === 0 ? 6 : day - 1));
  return r;
}

function isHard(t: WorkoutType): boolean {
  return t === 'threshold' || t === 'vo2max' || t === 'tempo';
}

function getGoalConfig(profile: RiderProfile): GoalConfig {
  return GOAL_CONFIG[profile.goal] ?? GOAL_CONFIG['fitness'];
}

// Minimum feasible total duration per type (minutes)
const TYPE_MIN_DUR: Partial<Record<WorkoutType, number>> = {
  recovery: 20, endurance: 30, tempo: 45, threshold: 50, vo2max: 62,
};

// Scale average session minutes by type-specific factor, then apply the
// goal's overall duration scale (e.g. weightloss gets longer sessions,
// return gets shorter ones).
function scaleDuration(type: WorkoutType, avgMins: number, goalScale: number): number {
  const scaled = avgMins * goalScale;
  let d: number;
  switch (type) {
    case 'recovery':  d = Math.min(Math.round(scaled * 0.6), 45); break;
    case 'endurance': d = Math.round(scaled * 1.2); break;
    case 'tempo':     d = Math.round(scaled); break;
    case 'threshold': d = Math.min(Math.round(scaled), 90); break;
    case 'vo2max':    d = Math.min(Math.round(scaled), 75); break;
    default:          d = Math.round(scaled);
  }
  const min = TYPE_MIN_DUR[type] ?? 20;
  return Math.max(d, min);
}

// Interleave hard/easy sessions so no two hard days are adjacent in the week
function spaceSessionsAcrossDays(
  sortedDays: number[],  // Mon-first sorted JS day indices
  sessions: WorkoutType[]
): WorkoutType[] {
  const hard = sessions.filter(isHard);
  const easy = sessions.filter(t => !isHard(t));

  // Build interleaved order: easy → hard → easy → hard …
  const interleaved: WorkoutType[] = [];
  let hi = 0, ei = 0;
  while (ei < easy.length || hi < hard.length) {
    if (ei < easy.length) interleaved.push(easy[ei++]);
    if (hi < hard.length) interleaved.push(hard[hi++]);
  }

  // Assign to days in sorted order
  const schedule: WorkoutType[] = Array(7).fill('rest') as WorkoutType[];
  sortedDays.forEach((day, i) => {
    if (i < interleaved.length) schedule[day] = interleaved[i];
  });
  return schedule;
}

function generateWeekWorkouts(profile: RiderProfile, weekStart: Date): Workout[] {
  const ftp = Math.max(100, parseInt(profile.ftp) || 200);
  const weeklyHours = Math.max(0.5, parseFloat(profile.weeklyHours) || 5);
  const goalCfg = getGoalConfig(profile);

  let avail = profile.daysAvailable
    .map(d => DAY_MAP[d])
    .filter((i): i is number => i !== undefined);
  if (avail.length === 0) avail = [1, 3, 6]; // Mon/Wed/Sat default

  const sortedDays = [...avail].sort((a, b) => monFirst(a) - monFirst(b));
  const nDays = sortedDays.length;
  const avgMins = Math.round((weeklyHours * 60) / nDays);

  const selected = goalCfg.template.slice(0, nDays);
  const schedule = spaceSessionsAcrossDays(sortedDays, selected);

  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + i);
    const dateStr = date.toISOString().split('T')[0];
    const type = schedule[date.getDay()];
    const dur = type === 'rest' ? 0 : scaleDuration(type, avgMins, goalCfg.durationScale);
    return buildWorkout(dateStr, type, ftp, dur, profile.goal);
  });
}

// Refresh plan if current week or (from Thursday) next week are not covered.
// Returns updated array, or null if nothing changed.
function refreshPlanIfNeeded(
  profile: RiderProfile,
  existing: Workout[]
): Workout[] | null {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thisMonday = getMondayOfWeek(today);
  const nextMonday = new Date(thisMonday);
  nextMonday.setDate(thisMonday.getDate() + 7);
  const afterNextMonday = new Date(nextMonday);
  afterNextMonday.setDate(nextMonday.getDate() + 7);

  const thisWeekStr   = thisMonday.toISOString().split('T')[0];
  const nextWeekStr   = nextMonday.toISOString().split('T')[0];
  const afterNextStr  = afterNextMonday.toISOString().split('T')[0];

  const covered = new Set(existing.map(w => w.date));

  const thisWeekMissing = !covered.has(thisWeekStr);
  const dow = today.getDay();
  const isThursdayOrLater = dow === 0 || dow >= 4;
  const nextWeekMissing = !covered.has(nextWeekStr);

  const needThis = thisWeekMissing;
  const needNext = isThursdayOrLater && nextWeekMissing;

  if (!needThis && !needNext) return null;

  // Keep everything outside the windows we're (re)generating
  let updated = existing.filter(w => {
    if (needThis && w.date >= thisWeekStr && w.date < nextWeekStr) return false;
    if (needNext && w.date >= nextWeekStr && w.date < afterNextStr) return false;
    return true;
  });

  if (needThis)  updated.push(...generateWeekWorkouts(profile, thisMonday));
  if (needNext)  updated.push(...generateWeekWorkouts(profile, nextMonday));

  updated.sort((a, b) => a.date.localeCompare(b.date));
  return updated;
}

// ── Coach chat responses ──────────────────────────────────────────────────

function coachReply(message: string, profile: RiderProfile | null): string {
  const name = profile?.name?.split(' ')[0] ?? 'rider';
  const m = message.toLowerCase();

  // Wellbeing & mental health — always respond with warmth first
  if (/stress|stressed|anxious|overwhelmed|burned out|burn out/.test(m))
    return `${name}, I hear you. When life feels overwhelming, even getting on the bike — however briefly — can help. But I'd never push you to train through that. If you need to step back, step back. Riding should add to your life, not add pressure. What would feel manageable right now?`;
  if (/low motivation|can't be bothered|no motivation|unmotivated|don't feel like/.test(m))
    return `That feeling is completely normal — every rider has weeks like this. You don't need to feel motivated to go; motivation often follows action. Try a short, easy ride with no goals. Just turn the pedals. If you still want to stop after 10 minutes, stop. No guilt.`;
  if (/mental health|mental wellbeing|mood|anxious|depression|feeling down|feeling low/.test(m))
    return `Thank you for sharing that with me, ${name}. Cycling can be genuinely powerful for mental wellbeing — the rhythm, the fresh air, the sense of control. I'll keep your plan gentle on the hard days. You don't have to earn rest, and you never have to train when you're struggling. I'm always here.`;
  if (/cycle|period|menstrual|hormones|pms|luteal|follicular|ovulation/.test(m))
    return `Your cycle is real training data, ${name}. In the follicular phase (week 1–2) you'll often feel stronger and recover faster — ideal for harder sessions. Around ovulation, energy peaks. In the luteal phase (week 3–4) and during your period, fatigue, cramps and lower perceived effort threshold are all normal. I'll adapt your plan around this when I can. The most important thing: listen to your body, not your ego.`;
  if (/tired|fatigue|exhausted|wrecked|dead legs/.test(m))
    return `${name}, fatigue is data and it matters. I'm dialling back your next session. Aim for 8+ hours of sleep, stay hydrated, and make sure you're eating enough. Adaptation happens during recovery, not during the ride — you are not failing by resting.`;
  if (/ftp|fitness test|power test/.test(m))
    return `Good time to think about testing. After 4–6 weeks of consistent training your gains will be measurable. Classic protocol: 20-min warm-up, then hold the highest average power you can sustain for 20 minutes. Multiply by 0.95 — that's your new FTP.`;
  if (/race|event|goal|target/.test(m))
    return `${profile?.targetEvent ? `Your target is ${profile.targetEvent}. ` : ''}Every session — even the easy ones — is building toward that. Trust the structure and stay consistent.`;
  if (/pain|hurt|injury|ache|sore knee|sore hip/.test(m))
    return `Don't push through pain. There's a difference between training discomfort and injury. Sharp or localised pain: take the day off. Rest is training, not failure. Where does it hurt?`;
  if (/weight|lose|lighter|lean|diet/.test(m))
    return `Don't undereat on training days — it tanks performance and stalls recovery. Focus on protein, complex carbs around workouts, and vegetables. Sustainable body composition follows fitness, not the other way around.`;
  if (/zwift|indoor|trainer|turbo/.test(m))
    return `${profile?.zwiftUser ? 'As a Zwift rider you know this: ' : ''}Indoor training is incredibly efficient — no coasting, no traffic. Just the work. Calibrate your trainer regularly for accurate power data.`;
  if (/zone 2|z2|easy ride|base/.test(m))
    return `Zone 2 is the backbone of endurance fitness. It builds mitochondrial density and fat oxidation. Most riders go too hard on easy days and pay for it on hard days. Keep it genuinely easy.`;
  if (/skip|miss|can't ride|no time|busy|kids|family|work/.test(m))
    return `Life comes first, ${name}. One missed session won't derail your fitness — and I'd never want you to feel guilty for being a parent, a partner, or a person. Pick up the plan where it is and carry on. Consistency over perfection, always.`;
  if (/hi|hello|hey|good morning|good afternoon|good evening/.test(m))
    return `Hey ${name}! How's training going? I'm here to help with workouts, answer plan questions, or talk through anything on your mind — training or otherwise.`;
  if (/nutrition|eat|food|carbs|protein|fuel/.test(m))
    return `Fuelling right is as important as training. Under 90 min you can often ride with just a small snack. Longer: 30–60g carbs/hr. Post-ride: protein + carbs within 45 minutes for optimal recovery.`;
  if (/cadence|rpm|spin|pedaling/.test(m))
    return `Cadence is a tool. Higher (90–100 rpm) reduces muscular stress and improves cardiovascular efficiency. Lower (70–80 rpm) builds strength. I prescribe targets in your workouts — stick to them for the intended stimulus.`;
  if (/sleep|sleeping|insomnia/.test(m))
    return `Sleep is the single most powerful recovery tool you have, ${name}. 7–9 hours is the target. If life is disrupting your sleep, I'll reduce training load — tired muscles don't adapt well. Protect your sleep window as much as you can.`;
  if (/busy|overwhelmed|juggling|balance/.test(m))
    return `You're doing a lot, ${name}. Your plan is built around your real life — not an idealised version of it. Short sessions still count. Imperfect consistency beats perfect inconsistency every time.`;

  const defaults = [
    `Consistency is the most underrated variable, ${name}. Show up for the easy days, execute the hard days well, and let recovery work. Fitness follows.`,
    `Every session has a purpose — even the easy ones are building your engine. Trust the plan.`,
    `I'm watching your training load closely. Keep communicating like this — the more context I have, the better I can tune your plan. How's your sleep been?`,
    `${name}, you're building something real. Fitness isn't linear — there will be hard weeks and breakthrough weeks. Stay patient with the process.`,
    `Remember why you started. Whether it's performance, wellbeing, or just time for yourself — it all counts. I'm here for all of it.`,
  ];
  return defaults[Math.floor(Math.random() * defaults.length)];
}

// ── Provider ──────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [completedRides, setCompletedRides] = useState<CompletedRide[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [loggedIn, em, prof, wkts, rides, msgs] = await Promise.all([
          AsyncStorage.getItem('isLoggedIn'),
          AsyncStorage.getItem('email'),
          AsyncStorage.getItem('profile'),
          AsyncStorage.getItem('workouts'),
          AsyncStorage.getItem('completedRides'),
          AsyncStorage.getItem('chatMessages'),
        ]);
        if (loggedIn === 'true') setIsLoggedIn(true);
        if (em) setEmail(em);

        const parsedProfile: RiderProfile | null = prof ? JSON.parse(prof) : null;
        let loadedWorkouts: Workout[] = wkts ? JSON.parse(wkts) : [];

        if (parsedProfile) {
          setProfile(parsedProfile);
          // Roll plan forward if current week or (Thu+) next week are missing
          const refreshed = refreshPlanIfNeeded(parsedProfile, loadedWorkouts);
          if (refreshed) {
            loadedWorkouts = refreshed;
            await AsyncStorage.setItem('workouts', JSON.stringify(refreshed));
          }
        }

        setWorkouts(loadedWorkouts);
        if (rides) setCompletedRides(JSON.parse(rides));
        if (msgs)  setChatMessages(JSON.parse(msgs));
      } catch (_) { /* ignore */ }
      setIsLoading(false);
    })();
  }, []);

  async function login(em: string) {
    await AsyncStorage.multiSet([['isLoggedIn', 'true'], ['email', em]]);
    setIsLoggedIn(true);
    setEmail(em);
  }

  async function logout() {
    await AsyncStorage.multiRemove(['isLoggedIn', 'email', 'profile', 'workouts', 'completedRides', 'chatMessages']);
    setIsLoggedIn(false);
    setEmail('');
    setProfile(null);
    setWorkouts([]);
    setCompletedRides([]);
    setChatMessages([]);
  }

  async function saveProfile(p: RiderProfile) {
    await AsyncStorage.setItem('profile', JSON.stringify(p));
    setProfile(p);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const thisMonday = getMondayOfWeek(today);
    const nextMonday = new Date(thisMonday);
    nextMonday.setDate(thisMonday.getDate() + 7);
    const afterNextMonday = new Date(nextMonday);
    afterNextMonday.setDate(nextMonday.getDate() + 7);

    const thisWeekStr  = thisMonday.toISOString().split('T')[0];
    const afterNextStr = afterNextMonday.toISOString().split('T')[0];

    // Keep completed-ride history from before this week; replace current + next week
    const historical = workouts.filter(
      w => w.date < thisWeekStr || w.date >= afterNextStr
    );

    const fresh = [
      ...generateWeekWorkouts(p, thisMonday),
      ...generateWeekWorkouts(p, nextMonday),
    ];

    const all = [...historical, ...fresh].sort((a, b) => a.date.localeCompare(b.date));
    await AsyncStorage.setItem('workouts', JSON.stringify(all));
    setWorkouts(all);
  }

  function isRideCompleted(workoutId: string) {
    return completedRides.some(r => r.workoutId === workoutId);
  }

  async function completeRide(workoutId: string, feeling: string, notes: string) {
    const ride: CompletedRide = {
      workoutId, feeling, notes,
      date: new Date().toISOString().split('T')[0],
    };
    const updated = [...completedRides, ride];
    setCompletedRides(updated);
    await AsyncStorage.setItem('completedRides', JSON.stringify(updated));
  }

  function getWorkoutForDate(date: string) {
    return workouts.find(w => w.date === date);
  }

  async function sendMessage(content: string) {
    const uid = `${Date.now()}${Math.random().toString(36).substr(2, 6)}`;
    const userMsg: ChatMessage = { id: uid, role: 'user', content, timestamp: Date.now() };
    const withUser = [...chatMessages, userMsg];
    setChatMessages(withUser);
    await AsyncStorage.setItem('chatMessages', JSON.stringify(withUser));

    setTimeout(async () => {
      const cid = `${Date.now()}${Math.random().toString(36).substr(2, 6)}`;
      const coachMsg: ChatMessage = {
        id: cid, role: 'coach',
        content: coachReply(content, profile),
        timestamp: Date.now(),
      };
      setChatMessages(prev => {
        const updated = [...prev, coachMsg];
        AsyncStorage.setItem('chatMessages', JSON.stringify(updated)).catch(() => {});
        return updated;
      });
    }, 1200);
  }

  return (
    <AppContext.Provider value={{
      isLoading, isLoggedIn, email, profile, workouts, completedRides, chatMessages,
      login, logout, saveProfile, completeRide, sendMessage, isRideCompleted, getWorkoutForDate,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
