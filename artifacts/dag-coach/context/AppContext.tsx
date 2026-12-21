import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  mkInterval,
  calcTSS,
  sanitiseFTP,
  wattsForZone,
  ZONES,
} from '../constants/ftpZones';
import {
  interpretRPE,
  interpretStructuredFeeling,
  detectFatiguePattern,
  getWeekRides,
  weekRideSummary,
  FEELING_LABELS,
  type StructuredFeeling,
} from '../utils/feedbackInterpreter';
import {
  parseStoredCheckin,
  generateAdaptiveProposal,
  generatePostRideProposal,
  detectCoachProposalFromMessage,
  applyProposedChange,
  type DailyCheckin,
  type ProposedWorkoutChange,
  type EnergyLevel,
  type SleepQuality,
  type ReadinessLevel,
  type HealthFlag,
} from '../utils/adaptiveEngine';
import {
  buildCoachHistorySummary,
  estimateTssFromRide,
  rescheduleFutureWorkout,
  type CoachHistorySummary,
} from '../utils/trainingCalendar';

export type {
  DailyCheckin,
  ProposedWorkoutChange,
  EnergyLevel,
  SleepQuality,
  ReadinessLevel,
  HealthFlag,
};
// getSiteUrl imported lazily to avoid circular dep issues at module init time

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
  /** Goal-specific "Why am I doing this today?" explanation */
  coachNotes: string;
  /** Physiological objective — what this session type actually trains */
  coachingObjective: string;
  warmup: WorkoutInterval;
  intervals: WorkoutInterval[];
  cooldown: WorkoutInterval;
  /** Pre-ride and during-ride nutrition guidance */
  nutritionNotes: string;
  /** Post-ride recovery guidance */
  recoveryAdvice: string;
  estimatedIF: number;
}

export interface CompletedRide {
  /** Unique ride ID — supports multiple rides on the same day */
  id?: string;
  workoutId: string;
  date: string;
  /** Optional title for manually logged / historical rides */
  title?: string;
  /** Optional workout type for manually logged / historical rides */
  type?: WorkoutType;
  /** Optional actual ride metrics */
  durationMins?: number;
  distanceKm?: number;
  avgPowerWatts?: number;
  avgHeartRate?: number;
  tss?: number;
  /** Legacy free-text feeling kept for backward compat */
  feeling: string;
  notes: string;
  /** RPE 1–10; undefined on rides logged before this feature */
  rpe?: number;
  /** Structured feeling key; undefined on rides logged before this feature */
  structuredFeeling?: string;
  /** Origin of record for deduplication & Supabase sync */
  source?: 'planned' | 'manual';
  updatedAt?: number;
}

export interface RideMetricsInput {
  durationMins?: number;
  distanceKm?: number;
  avgPowerWatts?: number;
  avgHeartRate?: number;
  tss?: number;
}

export interface ManualRideInput extends RideMetricsInput {
  date: string;
  title: string;
  type: WorkoutType;
  rpe: number;
  structuredFeeling: string;
  notes: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'coach';
  content: string;
  timestamp: number;
  proposedChange?: ProposedWorkoutChange;
}

interface AppContextType {
  isLoading: boolean;
  isCoachTyping: boolean;
  isLoggedIn: boolean;
  isPasswordRecovery: boolean;
  email: string;
  user: User | null;
  profile: RiderProfile | null;
  workouts: Workout[];
  completedRides: CompletedRide[];
  chatMessages: ChatMessage[];
  todayCheckin: DailyCheckin | null;
  pendingProposal: ProposedWorkoutChange | null;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  clearPasswordRecovery: () => void;
  saveProfile: (profile: RiderProfile) => Promise<void>;
  completeRide: (
    workoutId: string,
    feeling: string,
    notes: string,
    rpe: number,
    structuredFeeling: string,
    metrics?: RideMetricsInput,
  ) => Promise<void>;
  logHistoricalRide: (input: ManualRideInput) => Promise<void>;
  rescheduleWorkout: (fromDate: string, toDate: string) => Promise<{ ok: boolean; error?: string }>;
  sendMessage: (content: string) => Promise<void>;
  saveDailyCheckin: (checkin: DailyCheckin) => Promise<void>;
  clearDailyCheckin: () => Promise<void>;
  applyWorkoutProposal: (proposal: ProposedWorkoutChange, chatMessageId?: string) => Promise<boolean>;
  dismissWorkoutProposal: (proposalId: string, chatMessageId?: string) => Promise<void>;
  isRideCompleted: (workoutId: string) => boolean;
  getWorkoutForDate: (date: string) => Workout | undefined;
  getRidesForDate: (date: string) => CompletedRide[];
}

const AppContext = createContext<AppContextType | null>(null);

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
      recovery:  'Hard training only works when recovery keeps pace with it. Skip these sessions and the hard ones stop producing gains. Protect your recovery days — they\'re part of the programme.',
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

// ── Workout coaching metadata ─────────────────────────────────────────────

/** Physiological objective per session type — what the session actually trains */
const COACHING_OBJECTIVES: Record<WorkoutType, string> = {
  rest:      'Full rest. Adaptation happens during recovery, not during the ride. This day is doing the work.',
  recovery:  'Active recovery. Promote circulation and flush metabolic waste without adding training stress. No fitness is built here — but your ability to absorb the next hard session is.',
  endurance: 'Aerobic base development. Build mitochondrial density, train fat oxidation, and condition the cardiovascular system for sustained efforts. Everything else in your programme sits on top of this foundation.',
  tempo:     'Lactate threshold development. Raise the power you can sustain before fatigue accumulates — the zone that directly governs your speed on climbs, in groups, and over extended efforts.',
  threshold: 'FTP development. Raise your one-hour power ceiling by repeatedly stressing it. The single most impactful session type for improving your overall cycling performance.',
  vo2max:    'VO2max development. Expand your aerobic ceiling — the maximum rate your body can deliver and use oxygen. Every zone below it becomes relatively easier as this ceiling rises.',
};

/** Post-ride recovery guidance per session type */
const RECOVERY_ADVICE: Record<WorkoutType, string> = {
  rest:      'Eat normal balanced meals today. Prioritise protein across the day to support muscle repair. A short walk is fine but no intentional exercise.',
  recovery:  'No special recovery needed after a recovery ride. Drink a glass of water, eat normally, and get off your feet. Your body will not be significantly stressed.',
  endurance: 'Eat a balanced meal within 90 minutes — aim for roughly equal parts protein and carbohydrate. For rides over 90 minutes, add extra carbohydrate to replenish glycogen. Stay well-hydrated for the rest of the day. Light stretching of hip flexors and calves is worthwhile after longer sessions.',
  tempo:     'Refuel within 45 minutes. Target 20–25 g protein and 40–60 g carbohydrate (a recovery shake, rice with chicken, or Greek yoghurt with fruit all work well). If this was an evening session, protect sleep quality — your body does most of its repair in the first 3 hours of sleep.',
  threshold: 'This was a hard session. Eat within 30 minutes — 20–25 g protein and 50–70 g carbohydrate is the priority. Some leg heaviness tomorrow is normal; it means the session landed well. Protect tonight\'s sleep above everything else.',
  vo2max:    'Immediate nutrition is critical after VO2max work. Consume 40 g carbohydrate and 20–25 g protein within 20 minutes — a recovery shake is the simplest option. Sit quietly, hydrate, and give yourself a few minutes before getting up. Plan an easy or rest day tomorrow; the adaptation from this session requires 48 hours to complete.',
};

/** Goal- and type-specific session title */
function sessionTitle(type: WorkoutType, goal: string): string {
  const map: Partial<Record<WorkoutType, Record<string, string>>> = {
    rest: { default: 'Rest Day' },
    recovery: {
      wellbeing: 'Gentle Reset',
      return:    'Easy Active Recovery',
      default:   'Recovery Ride',
    },
    endurance: {
      wellbeing:  'Easy Ride — Mind & Legs',
      weightloss: 'Fat-Burn Zone Ride',
      sportive:   'Long Saddle Time',
      return:     'Easy Comeback Ride',
      faster:     'Aerobic Base Builder',
      race:       'Aerobic Maintenance Ride',
      fitness:    'Steady Endurance Ride',
      default:    'Endurance Ride',
    },
    tempo: {
      fitness:    'Tempo — Build Your Engine',
      sportive:   'Sportive Pace Practice',
      race:       'Race Pace — Tempo Blocks',
      weightloss: 'Metabolic Booster — Tempo',
      faster:     'Sustained Power — Tempo',
      default:    'Tempo Intervals',
    },
    threshold: {
      fitness:  'FTP Builder — Threshold Work',
      faster:   'FTP Attack — Threshold Blocks',
      race:     'Race Intensity — Threshold',
      default:  'Threshold Intervals',
    },
    vo2max: {
      faster:  'Ceiling Raiser — VO2max',
      race:    'Race-Ready — VO2max Efforts',
      default: 'VO2max Intervals',
    },
  };
  const byGoal = map[type];
  if (!byGoal) return 'Endurance Ride';
  return byGoal[goal] ?? byGoal['default'] ?? 'Endurance Ride';
}

// ── Workout builders ──────────────────────────────────────────────────────
// Every interval carries %FTP in its description so a rider can execute
// without looking up their power numbers.  Durations are validated before
// building — no interval can be ≤ 0.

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
  const title = sessionTitle(type, goal);
  const coachingObjective = COACHING_OBJECTIVES[type];
  const recoveryAdvice = RECOVERY_ADVICE[type];
  const coachWhy = cfg.purpose[type] ?? '';

  if (type === 'rest') {
    return {
      id, date, title, type, durationMins: 0, tss: 0,
      coachNotes: coachWhy ||
        'Full rest day. Light walking is fine. Your body adapts during recovery — not during the ride.',
      coachingObjective, recoveryAdvice,
      warmup: empty, intervals: [], cooldown: empty,
      nutritionNotes: 'Normal meals today. Prioritise protein to support muscle repair.',
      estimatedIF: 0,
    };
  }

  switch (type) {
    case 'recovery': {
      // warmup(5) + block(dur-15) + cooldown(10). Total capped 20–45 min.
      const dur   = Math.max(20, Math.min(rawDur, 45));
      const block = Math.max(5, dur - 15);
      const IF    = 0.50;
      const pLoW  = Math.round(ftp * 0.40);
      const pHiW  = Math.round(ftp * 0.55);
      return {
        id, date, title, type,
        durationMins: dur, tss: calcTSS(dur, IF), estimatedIF: IF,
        coachNotes: coachWhy ||
          'Genuinely easy — lower than you think you need. This clears fatigue and primes you for the next session.',
        coachingObjective, recoveryAdvice,
        warmup: mkInterval(
          'Easy Start', 5, ftp, 0.42, 0.52, 80, 90, false,
          'Very easy spin — no pressure, just get blood moving. 42–52% FTP.',
        ),
        intervals: [mkInterval(
          'Recovery Block', block, ftp, 0.40, 0.55, 85, 95, false,
          `Zone 1 — 40–55% FTP (${pLoW}–${pHiW}w). Breathing should be completely effortless. If your heart rate drifts above 65% of max, ease back straight away.`,
        )],
        cooldown: mkInterval(
          'Wind Down', 10, ftp, 0.38, 0.48, 75, 85, false,
          'Slower than the main block. Gradual wind-down — let your heart rate drift toward resting.',
        ),
        nutritionNotes: 'No fuel needed for a recovery ride. Water only. Eat a normal meal afterwards.',
      };
    }

    case 'endurance': {
      // warmup(10) + main block(dur-20) + cooldown(10). Total ≥ 30 min.
      // Gentle goals → Zone 1–2; standard → Zone 2.
      const dur   = Math.max(30, rawDur);
      const block = Math.max(10, dur - 20);
      const IF    = isGentle ? 0.62 : 0.65;
      const pLo   = isGentle ? 0.50 : 0.56;
      const pHi   = isGentle ? 0.68 : 0.75;
      const pLoW  = Math.round(ftp * pLo);
      const pHiW  = Math.round(ftp * pHi);
      const zoneLabel = isGentle ? 'Zone 1–2' : 'Zone 2';
      const blockNote = isGentle
        ? `${zoneLabel} — ${Math.round(pLo*100)}–${Math.round(pHi*100)}% FTP (${pLoW}–${pHiW}w). Fully conversational pace. If you can't hold a relaxed sentence, ease off immediately.`
        : `${zoneLabel} — ${Math.round(pLo*100)}–${Math.round(pHi*100)}% FTP (${pLoW}–${pHiW}w). Comfortably sustainable — full sentences without pausing. Resist the urge to push harder; the adaptation is happening exactly at this pace.`;
      return {
        id, date, title, type,
        durationMins: dur, tss: calcTSS(dur, IF), estimatedIF: IF,
        coachNotes: coachWhy ||
          'Zone 2 is the foundation of fitness. Keep it easy — resist the urge to push.',
        coachingObjective, recoveryAdvice,
        warmup: mkInterval(
          'Warm-Up', 10, ftp, 0.44, 0.55, 85, 95, false,
          'Easy spin — gradually build from a gentle roll to a comfortable endurance pace. 44–55% FTP.',
        ),
        intervals: [mkInterval('Endurance Block', block, ftp, pLo, pHi, 85, 95, false, blockNote)],
        cooldown: mkInterval(
          'Cool-Down', 10, ftp, 0.44, 0.55, 80, 90, false,
          'Drop below warm-up pace. Let your heart rate settle fully before you stop.',
        ),
        nutritionNotes: dur >= 90
          ? `Eat a light meal 90–120 min before. Drink every 15 min on the bike. Over 90 min: 30–60 g carbs/hr (energy bar, gel, or banana per 45 min).`
          : isGentle
            ? 'Water only if under 60 min. Light snack (banana, toast) 30–60 min before longer rides.'
            : 'Hydrate every 15 min. Rides over 60 min: small snack before and electrolytes during.',
      };
    }

    case 'tempo': {
      // warmup(15) + 2–3 blocks + recovery(5) between each + cooldown(10).
      // Use 3 blocks when dur ≥ 59 (min 8-min blocks); otherwise 2 blocks.
      const dur    = Math.max(45, rawDur);
      const use3   = dur >= 59;
      const ovhd   = use3 ? 35 : 30;  // 15 warmup + 5*(n-1) recovery + 10 cooldown
      const bMins  = Math.max(8, Math.floor((dur - ovhd) / (use3 ? 3 : 2)));
      const pLo    = 0.76; const pHi = 0.90;
      const pLoW   = Math.round(ftp * pLo); const pHiW = Math.round(ftp * pHi);
      const IF     = 0.83;
      const nBlocks = use3 ? 3 : 2;
      const blocks: WorkoutInterval[] = [];
      for (let i = 0; i < nBlocks; i++) {
        blocks.push(mkInterval(
          `Tempo Block ${i + 1}`, bMins, ftp, pLo, pHi, 88, 95, false,
          i === 0
            ? `Zone 3 — ${Math.round(pLo*100)}–${Math.round(pHi*100)}% FTP (${pLoW}–${pHiW}w). Find your rhythm early and lock it in. 'Comfortably hard' — short sentences only. Don't start too fast.`
            : i === nBlocks - 1
              ? `Final block — match your power from Block 1 exactly. Your legs will feel it. Hold your position and your cadence; that is the entire point of this block.`
              : `Match Block 1. Same power, same cadence, same position on the bike. This is where the session is won.`,
        ));
        if (i < nBlocks - 1)
          blocks.push(mkInterval(
            'Recovery', 5, ftp, 0.44, 0.55, 85, 95, true,
            'Easy spin — let your breathing settle. Take every second of this; the full 5 minutes here sets you up for the next block.',
          ));
      }
      return {
        id, date, title, type,
        durationMins: dur, tss: calcTSS(dur, IF), estimatedIF: IF,
        coachNotes: coachWhy ||
          'Comfortably hard. Short sentences only. Find a steady rhythm and hold it.',
        coachingObjective, recoveryAdvice,
        warmup: mkInterval(
          'Warm-Up + Activation', 15, ftp, 0.44, 0.55, 85, 95, false,
          'Easy 12 min build, then 3×30 s at 85–90% FTP with 30 s easy between — primes the system for what\'s ahead. Take the full warm-up, it earns you a better session.',
        ),
        intervals: blocks,
        cooldown: mkInterval(
          'Cool-Down', 10, ftp, 0.44, 0.55, 80, 90, false,
          'Lower than warm-up pace. Flush the legs — no rushing off the bike.',
        ),
        nutritionNotes: `20–30 g carbs 30–45 min before (banana, energy bar, rice cakes). If over 75 min total: 30–45 g/hr on the bike. Eat a recovery meal within 45 min of finishing.`,
      };
    }

    case 'threshold': {
      // warmup(15) + N×interval + (N-1)×recovery(5) + cooldown(10).
      // Interval length fills the available time so durationMins is exact.
      const dur     = Math.max(50, rawDur);
      const reps    = dur >= 65 ? 3 : 2;
      const ovhd    = 25 + 5 * (reps - 1);   // 30 for 2 reps, 35 for 3 reps
      const iMins   = Math.max(8, Math.floor((dur - ovhd) / reps));
      const IF      = 0.96;
      const pLo     = 0.91; const pHi = 1.05;
      const pLoW    = Math.round(ftp * pLo); const pHiW = Math.round(ftp * pHi);
      const ints: WorkoutInterval[] = [];
      for (let i = 0; i < reps; i++) {
        ints.push(mkInterval(
          `Threshold ${i + 1}`, iMins, ftp, pLo, pHi, 85, 95, false,
          i === 0
            ? `Zone 4 — ${Math.round(pLo*100)}–${Math.round(pHi*100)}% FTP (${pLoW}–${pHiW}w). Right at your limit — sustainable, but only just. Settle in the first 2 minutes, then lock in and hold.`
            : i === reps - 1
              ? `Last interval. Legs will be heavy — that is expected. Match your power from Interval 1. Breathe rhythmically and empty the tank completely.`
              : `Match Interval 1 exactly — same power, same cadence. The discomfort is the training signal. Hold your position on the bike.`,
        ));
        if (i < reps - 1)
          ints.push(mkInterval(
            'Recovery', 5, ftp, 0.44, 0.55, 80, 90, true,
            'Genuine recovery — take all of it. Pedal easy, breathe deeply. Your heart rate should start dropping before the next interval begins.',
          ));
      }
      return {
        id, date, title, type,
        durationMins: dur, tss: calcTSS(dur, IF), estimatedIF: IF,
        coachNotes: coachWhy ||
          'The key session. Hold the power when it gets uncomfortable — that is exactly where the gains are.',
        coachingObjective, recoveryAdvice,
        warmup: mkInterval(
          'Warm-Up + Activation', 15, ftp, 0.44, 0.55, 85, 95, false,
          `Easy 12 min build, then 3×1 min at 91–100% FTP (${Math.round(ftp*0.91)}–${Math.round(ftp*1.00)}w) with 1 min easy between. These short activation efforts prime your system for what's ahead — take every rep.`,
        ),
        intervals: ints,
        cooldown: mkInterval(
          'Cool-Down', 10, ftp, 0.44, 0.55, 80, 90, false,
          'Easy spin — flush the legs. Take the full 10 minutes; this is part of the session.',
        ),
        nutritionNotes: `Full meal 2–3 hrs before — complex carbs + protein (pasta, rice, oats). On the bike: 60 g carbs/hr (2 gels or 1 energy bar per 45 min). Recovery meal within 30–45 min of finishing.`,
      };
    }

    case 'vo2max': {
      // warmup(20) + N×(4 on + 4 off) + cooldown(10).
      // 4 reps → 62 min; 5 reps → 70 min.
      const dur  = Math.max(62, rawDur);
      const reps = dur >= 70 ? 5 : 4;
      const IF   = 1.10;
      const pLo  = 1.06; const pHi = 1.20;
      const pLoW = Math.round(ftp * pLo); const pHiW = Math.round(ftp * pHi);
      const ints: WorkoutInterval[] = [];
      for (let i = 0; i < reps; i++) {
        ints.push(mkInterval(
          `VO2max ${i + 1}`, 4, ftp, pLo, pHi, 95, 110, false,
          i === 0
            ? `Zone 5 — ${Math.round(pLo*100)}–${Math.round(pHi*100)}% FTP (${pLoW}–${pHiW}w). Fully all-out sustainable effort. You should be breathing very heavily by minute 2. Give everything you have — that's the whole point.`
            : i === reps - 1
              ? `Last effort — empty the tank. Don't pace yourself. Everything you have left goes into these 4 minutes.`
              : `Match your first effort. Breathing should be maximal by minute 2. Hold cadence even if power drops slightly in the final minute.`,
        ));
        ints.push(mkInterval(
          'Full Recovery', 4, ftp, 0.44, 0.55, 75, 85, true,
          i < reps - 1
            ? 'Pedal gently. Heart rate will not return to resting — that is expected. The partial recovery IS the session design. Prepare mentally for the next effort.'
            : 'Final recovery — well done. Pedal gently until breathing settles, then begin cool-down.',
        ));
      }
      return {
        id, date, title, type,
        durationMins: dur, tss: calcTSS(dur, IF), estimatedIF: IF,
        coachNotes: coachWhy ||
          'Short, demanding, and worth every second. Rest fully between efforts — the recovery is what makes the next interval possible.',
        coachingObjective, recoveryAdvice,
        warmup: mkInterval(
          'Warm-Up + Activation', 20, ftp, 0.44, 0.55, 90, 100, false,
          `Easy 17 min build, then 3×1 min at 106%+ FTP (${Math.round(ftp*1.06)}w+) with 1 min easy between. These activation efforts prime your cardiovascular system — take every rep seriously. Your last one should feel genuinely hard.`,
        ),
        intervals: ints,
        cooldown: mkInterval(
          'Cool-Down', 10, ftp, 0.44, 0.55, 75, 85, false,
          'Very easy spin. You have just done something hard. Take the full 10 minutes before stopping.',
        ),
        nutritionNotes: `Digestible carbs 60–90 min before — not a heavy meal (banana, oat bar, rice cakes). Optional: caffeine 45 min before. On the bike: sip water during each recovery. Eat a recovery meal or shake immediately after.`,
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
  // sanitiseFTP clamps to 60–600 W and falls back to 200 W for missing/invalid input
  const ftp = sanitiseFTP(profile.ftp);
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

// ── Coach context ─────────────────────────────────────────────────────────

/**
 * Full training context assembled by sendMessage and passed to the coaching engine.
 * This replaces the old (message, profile) signature, giving the coach access to
 * today's workout, the week's schedule, completed rides, and conversation history.
 */
interface CoachContext {
  /** ISO date string 'YYYY-MM-DD' representing today */
  today: string;
  profile: RiderProfile | null;
  /** Today's planned workout (null when off-plan or no plan generated yet) */
  todayWorkout: Workout | null;
  /** All workouts for the current Mon–Sun week */
  weekWorkouts: Workout[];
  /** All rides the rider has logged (lifetime, for completed-this-week detection) */
  completedRides: CompletedRide[];
  /** Last 8 chat messages for lightweight conversation continuity */
  recentChat: ChatMessage[];
  /** Today's daily check-in signals (energy, sleep, fatigue, stress, time, health, cycle symptoms) */
  todayCheckin?: DailyCheckin | null;
  /** Deduplicated 7-day & 30-day historical load summary (prevents double-counting) */
  historySummary?: CoachHistorySummary;
}

// ── Coaching display helpers ───────────────────────────────────────────────

function fmtWorkoutType(type: WorkoutType | undefined): string {
  const labels: Partial<Record<WorkoutType, string>> = {
    endurance: 'endurance ride',
    tempo:     'tempo session',
    threshold: 'threshold session',
    vo2max:    'VO2max session',
    recovery:  'recovery ride',
    rest:      'rest day',
  };
  return type ? (labels[type] ?? 'session') : 'session';
}

function workoutOneLiner(w: Workout): string {
  if (w.type === 'rest') return 'Rest day';
  return `${w.title}  (${w.durationMins} min · ~${w.tss} TSS)`;
}

function nextPlannedSession(weekWorkouts: Workout[], today: string): Workout | null {
  return (
    weekWorkouts
      .filter(w => w.date > today && w.type !== 'rest')
      .sort((a, b) => a.date.localeCompare(b.date))[0] ?? null
  );
}

/**
 * Returns a phrase that completes "…this session is about ___"
 * given the rider's goal key and the workout type.
 */
function goalRationale(goal: string, type: WorkoutType): string {
  const map: Partial<Record<string, Partial<Record<WorkoutType, string>>>> = {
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
  return map[goal]?.[type] ?? 'building your fitness one session at a time.';
}

interface WeekStats {
  totalSessions:    number;
  completedCount:   number;
  remainingCount:   number;
  totalTSS:         number;
  earnedTSS:        number;
  hardestRemaining: Workout | null;
}

function computeWeekStats(weekWorkouts: Workout[], completedRides: CompletedRide[]): WeekStats {
  const nonRest = weekWorkouts.filter(w => w.type !== 'rest');
  const completedIds = new Set(completedRides.map(r => r.workoutId));
  const completedThisWeek = nonRest.filter(w => completedIds.has(w.id));
  const remaining = nonRest.filter(w => !completedIds.has(w.id));
  const typePriority: WorkoutType[] = ['vo2max', 'threshold', 'tempo', 'endurance', 'recovery'];
  const hardestRemaining =
    [...remaining].sort(
      (a, b) => typePriority.indexOf(a.type) - typePriority.indexOf(b.type)
    )[0] ?? null;
  return {
    totalSessions:    nonRest.length,
    completedCount:   completedThisWeek.length,
    remainingCount:   remaining.length,
    totalTSS:         nonRest.reduce((s, w) => s + w.tss, 0),
    earnedTSS:        completedThisWeek.reduce((s, w) => s + w.tss, 0),
    hardestRemaining,
  };
}

// ── Intent detector ────────────────────────────────────────────────────────

const matchIntent = {
  greeting:       (m: string) => /^(hi|hey|hello|good morning|good afternoon|good evening|hiya|howdy)\b/.test(m),
  stress:         (m: string) => /stress(?:ed)?|burned? out|overwhelmed/.test(m),
  lowMotivation:  (m: string) => /low motivation|can'?t be bothered|no motivation|unmotivated|don'?t feel like/.test(m),
  mentalHealth:   (m: string) => /mental health|mental wellbeing|depression|feeling (?:down|low)/.test(m),
  mood:           (m: string) => /\bmood\b|anxious|anxiety/.test(m),
  cycle:          (m: string) => /\bcycle\b|period|menstrual|hormones|\bpms\b|luteal|follicular|ovulation/.test(m),
  fatigueIllness: (m: string) => /tired|fatigue|exhausted|wrecked|dead legs|sick|\bill\b|illness|\bcold\b|fever|unwell|sore (?:legs?|muscles?)/.test(m),
  injury:         (m: string) => /(?:sharp |knee |hip |back |ankle |shoulder )?(?:pain|hurt(?!le)|injur(?:y|ed)|strain|pulled)\b|sore (?:knee|hip|back|ankle|shoulder)/.test(m),
  preBriefing:    (m: string) => /brief(?:ing)? me|pre.?ride|before (?:my |the )?(?:ride|session|workout)|about to (?:ride|train)|ready to (?:ride|train|go)|(?:what(?:'s| is)|what do i have) (?:today|my session|on today|planned)|(?:today'?s|todays) (?:session|workout|ride|training)|tell me about today|what(?:'s| is) (?:today|on today|planned today|my workout)/.test(m),
  postRide:       (m: string) => /just (?:finished|done|completed|ridden)|finished (?:my |the )?(?:ride|session|workout)|done (?:my |the )?(?:ride|session|workout)|how (?:did|was) (?:i do|it go|that go|my (?:ride|session))|completed (?:my|the|a) (?:ride|session|workout)|after (?:my |the )?(?:ride|session)|post.?ride/.test(m),
  weekOverview:   (m: string) => /how(?:'s| is) my week|this week(?:'s)? (?:plan|schedule|sessions|workouts?)|week overview|how many sessions|what(?:'s| is) (?:coming up|the plan|left this week)|remaining (?:sessions?|workouts?|this week)|week (?:progress|summary|looking)/.test(m),
  workoutWhy:     (m: string) => /why (?:this|am i doing|are we doing|today'?s?) (?:workout|session|training|ride)|what(?:'s| is) the (?:point|purpose|reason|goal) (?:of|for) (?:today|this)|explain (?:this|today'?s?) (?:workout|session)|why do i have|why (?:the |a )?(?:threshold|tempo|endurance|vo2max|recovery)/.test(m),
  skipAdjust:     (m: string) => /can i skip|should i skip|miss(?:ing)? (?:today|this)|can'?t ride|no time today|too busy today|not going to (?:ride|train)|skip (?:today|this session)|won'?t make it/.test(m),
  ftpZones:       (m: string) => /\bftp\b|fitness test|power test|training zones?|my zones?|zone \d/.test(m),
  nutrition:      (m: string) => /nutrition|what (?:to |should i )?eat|carbs?|protein|fuel|pre.?ride (?:snack|meal)|energy (?:drink|gel)|\bgel\b/.test(m),
  cadence:        (m: string) => /cadence|\brpm\b|\bspin\b|pedal(?:l?ing)/.test(m),
  sleep:          (m: string) => /\bsleep\b|sleeping|insomnia|can'?t sleep/.test(m),
  zone2:          (m: string) => /zone 2|\bz2\b|easy ride|\bbase\b/.test(m),
  raceGoal:       (m: string) => /\brace\b|\bevent\b|target event|sportive|gran fondo/.test(m),
  weightBody:     (m: string) => /\bweight\b|lose weight|lighter|lean(?:er)?|\bdiet\b|body (?:comp|composition|fat)/.test(m),
  zwift:          (m: string) => /zwift|indoor (?:ride|training|workout)|\bturbo\b|\btrainer\b/.test(m),
  busy:           (m: string) => /\bbusy\b|juggling|life (?:gets?|got) in the way|(?:kids|family|work) (?:got|came) in/.test(m),
};

// ── Intent handlers ────────────────────────────────────────────────────────

function handleGreeting(ctx: CoachContext, name: string): string {
  const { todayWorkout, weekWorkouts, completedRides } = ctx;

  // Proactive fatigue awareness from this week's logged rides
  const wkRides  = getWeekRides(completedRides, weekWorkouts.map(w => w.id));
  const summary  = weekRideSummary(wkRides);
  const fatigueNote = summary.fatiguePattern.fatigued
    ? `\n\n⚠️ One thing worth mentioning: ${summary.fatiguePattern.reason} Keep that in mind today.`
    : '';

  if (!todayWorkout || todayWorkout.type === 'rest') {
    return `Hey ${name}! Rest day today — your body is doing the real work right now. Ask me about your training zones, your week, or anything on your mind.${fatigueNote}`;
  }

  // High recent RPE going into a hard session — flag it proactively
  const highEffortWarning =
    summary.avgRpe !== null &&
    summary.avgRpe >= 7 &&
    (todayWorkout.type === 'threshold' || todayWorkout.type === 'vo2max')
      ? ` Your recent sessions have averaged RPE ${summary.avgRpe.toFixed(1)} — worth listening to your legs through the warm-up today.`
      : '';

  return `Hey ${name}! You've got ${workoutOneLiner(todayWorkout)} on the plan today.${highEffortWarning} Ask me for a pre-ride briefing, or ask why this session was prescribed — I'm here.${fatigueNote}`;
}

function handlePreRideBriefing(ctx: CoachContext, name: string): string {
  const { todayWorkout, weekWorkouts, completedRides, today } = ctx;

  if (!todayWorkout || todayWorkout.type === 'rest') {
    const next = nextPlannedSession(weekWorkouts, today);
    return next
      ? `Today is a rest day, ${name} — your body is building right now. Your next session is ${workoutOneLiner(next)} on ${next.date}. Rest fully.`
      : `Today is a rest day. Enjoy it — recovery is half the training.`;
  }

  const {
    title, type, durationMins, tss,
    warmup, intervals, cooldown,
    coachingObjective, nutritionNotes,
  } = todayWorkout;

  // Week load context
  const stats    = computeWeekStats(weekWorkouts, completedRides);
  const wkRides  = getWeekRides(completedRides, weekWorkouts.map(w => w.id));
  const summary  = weekRideSummary(wkRides);

  const workingInts  = intervals.filter(i => !i.isRecovery);
  const recoveryInts = intervals.filter(i => i.isRecovery);

  const lines: string[] = [
    `📋 PRE-RIDE BRIEFING — ${title}`,
    `Duration: ${durationMins} min · Estimated TSS: ~${tss}`,
  ];

  // Week TSS progress — only show when there's something to report
  if (stats.totalTSS > 0) {
    lines.push(
      `Week so far: ${stats.earnedTSS} of ${stats.totalTSS} TSS · ${stats.completedCount}/${stats.totalSessions} sessions done`,
    );
  }

  lines.push('', `🎯 Objective: ${coachingObjective}`);

  // Recovery readiness caution — shown before intervals when fatigue is detected
  if (summary.fatiguePattern.fatigued) {
    lines.push(
      '',
      `⚠️ Recovery readiness: ${summary.fatiguePattern.reason}`,
      'Stay at the lower end of your target watt ranges today. Cut the session short if you feel flat 10 minutes into the main effort — that\'s not weakness, that\'s good training judgement.',
    );
  } else if (summary.avgRpe !== null && summary.avgRpe >= 7.5) {
    lines.push(
      '',
      `📊 Recent effort level: average RPE ${summary.avgRpe.toFixed(1)} this week. Warm up well and don\'t force it — quality over completion.`,
    );
  }

  lines.push(
    '',
    `🔥 Warm-up (${warmup.durationMins} min): ${warmup.wattsMin}–${warmup.wattsMax}w @ ${warmup.cadenceMin}–${warmup.cadenceMax} rpm`,
  );

  if (workingInts.length > 0) {
    const wi = workingInts[0];
    const ri = recoveryInts[0];
    const recStr = ri ? ` · Recovery: ${ri.durationMins} min @ ${ri.wattsMin}–${ri.wattsMax}w` : '';
    lines.push(
      `⚡ Intervals: ${workingInts.length} × ${wi.durationMins} min @ ${wi.wattsMin}–${wi.wattsMax}w (${wi.cadenceMin}–${wi.cadenceMax} rpm)${recStr}`
    );
  } else if (intervals.length > 0) {
    const main = intervals[0];
    lines.push(`⚡ Main effort: ${main.durationMins} min @ ${main.wattsMin}–${main.wattsMax}w`);
  }

  lines.push(`❄️ Cool-down (${cooldown.durationMins} min): easy spin @ ${cooldown.wattsMin}–${cooldown.wattsMax}w`);

  if (nutritionNotes) {
    lines.push('', `🍌 Nutrition: ${nutritionNotes}`);
  }

  const cueFocus: Partial<Record<WorkoutType, string>> = {
    endurance:  'Keep the power honest — if it feels easy, that\'s correct. Resist the urge to push.',
    tempo:      'Comfortably hard. Short sentences only. Find a rhythm and hold it.',
    threshold:  'This will feel uncomfortable. Lean into it — that\'s exactly where your FTP grows.',
    vo2max:     'Each interval should feel very hard. Recover fully between reps, then go again.',
    recovery:   'Genuinely easy. Soft pedalling. Let your legs clear, not work.',
  };
  const cue = cueFocus[type];
  if (cue) lines.push('', `💡 Key focus: ${cue}`);

  lines.push('', `Good luck out there, ${name}. Let me know how it goes.`);
  return lines.join('\n');
}

function handlePostRideDebrief(ctx: CoachContext, name: string, m: string): string {
  const { todayWorkout, weekWorkouts, today, completedRides } = ctx;

  // ── Pull structured data from today's logged ride ─────────────────────
  const todayRide = completedRides.find(r => r.date === today);
  const sf  = todayRide?.structuredFeeling;  // may be undefined for legacy rides
  const rpe = todayRide?.rpe;                // may be undefined for legacy rides

  // Safety: pain feeling always takes priority — no further coaching content
  if (sf === 'pain') {
    return [
      `Thanks for flagging that, ${name}.`,
      '',
      interpretStructuredFeeling('pain', todayWorkout?.type ?? ''),
    ].join('\n');
  }

  // ── Keyword fallback for when no structured data is stored ────────────
  const feltHard  = !sf && /hard|tough|struggled|brutal|difficult|heavy/.test(m);
  const feltGood  = !sf && /great|good|loved|amazing|strong|felt (?:strong|great|good)|enjoyed|fantastic/.test(m);
  const feltEasy  = !sf && /easy|felt easy|too easy|comfortable|cruised/.test(m);
  const feltTired = !sf && /tired|fatigue|exhausted/.test(m);

  const lines: string[] = [`Well done for getting it done, ${name}! 💪`];

  if (todayWorkout && todayWorkout.type !== 'rest') {
    lines.push('', `You completed: ${workoutOneLiner(todayWorkout)}`, '');

    // RPE line — only when structured data is available
    if (rpe !== undefined) {
      const { label, advice } = interpretRPE(rpe);
      lines.push(`RPE ${rpe}/10 — ${label}. ${advice}`);
    }

    // Feeling interpretation — structured data first, keyword fallback second
    if (sf) {
      lines.push('', interpretStructuredFeeling(sf, todayWorkout.type));
    } else if (feltHard) {
      if (todayWorkout.type === 'threshold' || todayWorkout.type === 'vo2max') {
        lines.push('That\'s exactly how it should feel. Threshold and VO2max sessions are meant to be hard — the discomfort is the adaptation signal. Well done for pushing through.');
      } else if (todayWorkout.type === 'tempo') {
        lines.push('Tempo can be deceptively tough mid-block. Check sleep and nutrition tonight — both are recovery levers you can pull right now.');
      } else if (todayWorkout.type === 'endurance') {
        lines.push('If an endurance session felt genuinely hard, that\'s a signal — possibly accumulated fatigue or under-fuelling. Eat well tonight and protect your sleep.');
      } else {
        lines.push('Noted. Fuel up and rest — your body is working hard.');
      }
    } else if (feltGood) {
      if (todayWorkout.type === 'threshold' || todayWorkout.type === 'vo2max') {
        lines.push('Feeling strong on a hard session — that\'s a fitness signal. Your body is adapting. 🔥');
      } else {
        lines.push('Great execution. Consistency like this is how fitness compounds over months.');
      }
    } else if (feltEasy) {
      if (todayWorkout.type === 'endurance' || todayWorkout.type === 'recovery') {
        lines.push('That\'s the goal for this session type. Easy days should feel easy — you\'re executing the plan perfectly.');
      } else {
        lines.push('If it felt genuinely easy at the target watts, that\'s a signal your FTP may have moved. Consider a retest soon.');
      }
    } else if (feltTired) {
      lines.push('Post-ride fatigue is normal, especially after harder sessions. If it\'s still there tomorrow morning, I\'d dial back the next session.');
    }

    // Rider notes from the log
    if (todayRide?.notes) {
      lines.push('', `📝 Your note: "${todayRide.notes}"`);
    }

    if (todayWorkout.recoveryAdvice) {
      lines.push('', `🔄 Recovery: ${todayWorkout.recoveryAdvice}`);
    }

    // Fatigue pattern — scan completed rides for this week's workouts
    const weekWorkoutIds = new Set(weekWorkouts.map(w => w.id));
    const weekRides = completedRides.filter(r => weekWorkoutIds.has(r.workoutId));
    const fatigue = detectFatiguePattern(weekRides);
    if (fatigue.fatigued) {
      lines.push('', `⚠️ Pattern this week: ${fatigue.reason} Consider adding a rest day or scaling back intensity.`);
    }

    const next = nextPlannedSession(weekWorkouts, today);
    if (next) {
      lines.push('', `Next up: ${workoutOneLiner(next)}.`);
      if (next.type === 'recovery') {
        lines.push('Good timing — an easy spin tomorrow will help flush today\'s fatigue.');
      } else if (next.type === 'threshold' || next.type === 'vo2max') {
        lines.push('Make sure you recover well tonight — tomorrow is a key session.');
      }
    }
  } else {
    lines.push('Every completed session is a deposit in the fitness bank. Well done.');
    const next = nextPlannedSession(weekWorkouts, today);
    if (next) lines.push('', `Next up: ${workoutOneLiner(next)}.`);
  }

  return lines.join('\n');
}

function handleFatigueIllness(ctx: CoachContext, name: string, m: string): string {
  const { todayWorkout, weekWorkouts, completedRides } = ctx;
  const isSick = /sick|\bill\b|illness|\bcold\b|fever|unwell/.test(m);

  // Pull actual ride data to validate the rider's complaint with real numbers
  const wkRides = getWeekRides(completedRides, weekWorkouts.map(w => w.id));
  const summary = weekRideSummary(wkRides);

  const lines: string[] = [`${name}, fatigue is data — and I'm taking it seriously.`, ''];

  // Validate with actual RPE data when available
  if (!isSick && summary.ratedCount >= 2 && summary.avgRpe !== null) {
    lines.push(
      `Your last ${summary.ratedCount} rated session${summary.ratedCount > 1 ? 's' : ''} averaged RPE ${summary.avgRpe.toFixed(1)} — your body's signal is backed by your own data.`,
      '',
    );
  } else if (!isSick && summary.dominantFeeling && ['exhausted', 'hard'].includes(summary.dominantFeeling)) {
    const label = FEELING_LABELS[summary.dominantFeeling as StructuredFeeling] ?? summary.dominantFeeling;
    lines.push(`Your logged rides this week tell the same story: "${label}" is the recurring theme.`, '');
  }

  if (isSick) {
    lines.push(
      'If you\'re genuinely ill — fever, cold, or feeling unwell — the answer is always rest. Training while sick extends illness and risks your heart. No session is worth that.',
      '',
      'Rule of thumb: symptoms above the neck (runny nose, mild headache) → gentle exercise is usually fine. Symptoms below the neck (chest, stomach, whole-body fatigue) → full rest.',
      '',
      'I\'d recommend skipping today\'s session and picking the plan back up when you feel better. Two or three days off won\'t meaningfully affect your fitness.'
    );
  } else if (todayWorkout) {
    if (todayWorkout.type === 'rest') {
      lines.push('Good news — today is already a rest day. Your plan has already given you the right answer. Sleep well tonight and you\'ll be in a much better position tomorrow.');
    } else if (todayWorkout.type === 'recovery') {
      lines.push(
        'Today is a recovery ride — which may actually help. A 30–45 min very easy spin promotes circulation and speeds recovery.',
        'But if you\'re truly exhausted, treat it as a full rest day instead. No guilt either way.'
      );
    } else if (todayWorkout.type === 'endurance') {
      lines.push(
        `Today is a ${todayWorkout.durationMins}-min endurance ride (~${todayWorkout.tss} TSS).`,
        'My recommendation: cut it to 30–40 min at Zone 1–2 only, or take a full rest day.',
        'Don\'t push to complete the full session on tired legs — you won\'t get the intended adaptation.'
      );
    } else {
      // tempo, threshold, vo2max
      lines.push(
        `Today was a ${fmtWorkoutType(todayWorkout.type)} — ${todayWorkout.durationMins} min · ~${todayWorkout.tss} TSS.`,
        'My recommendation: swap it for a 20–30 min easy recovery spin, or take a full rest day.',
        '',
        'A hard session on fatigued legs is counterproductive — you won\'t hit the power targets, you\'ll accumulate excess fatigue, and you risk the overreaching spiral. The smart play is recovery.'
      );
    }
  } else {
    lines.push('Rest is not failure — it\'s the other half of training. Adaptation happens during recovery.');
  }

  lines.push('', 'Priority tonight: 8+ hours of sleep, eat well (don\'t skip carbs), stay hydrated.');

  const stats = computeWeekStats(weekWorkouts, completedRides);
  if (stats.totalTSS > 0) {
    lines.push('', `Week so far: ${stats.earnedTSS} of ${stats.totalTSS} planned TSS · ${stats.completedCount}/${stats.totalSessions} sessions done.`);
  }

  return lines.join('\n');
}

function handleWeekOverview(ctx: CoachContext, name: string): string {
  const { weekWorkouts, today, completedRides } = ctx;

  if (weekWorkouts.length === 0) {
    return `${name}, your plan is loading — check the Planner tab or give it a moment.`;
  }

  const stats   = computeWeekStats(weekWorkouts, completedRides);
  const wkRides = getWeekRides(completedRides, weekWorkouts.map(w => w.id));
  const summary = weekRideSummary(wkRides);
  const sorted  = [...weekWorkouts].sort((a, b) => a.date.localeCompare(b.date));
  const lines: string[] = [`📅 THIS WEEK — ${name}`, ''];

  for (const w of sorted) {
    const isToday  = w.date === today;
    const dayLabel = new Date(w.date + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' });
    const ride     = completedRides.find(r => r.workoutId === w.id);
    const done     = !!ride;
    const icon     = done ? '✅' : isToday ? '👉' : w.date < today ? '·' : '○';

    if (w.type === 'rest') {
      lines.push(`${icon} ${dayLabel}  Rest`);
    } else {
      // Append RPE + feeling tags for completed rides that have structured data
      const rpeTag     = ride?.rpe !== undefined ? ` · RPE ${ride.rpe}` : '';
      const feelingTag = ride?.structuredFeeling
        ? ` · ${FEELING_LABELS[ride.structuredFeeling as StructuredFeeling] ?? ride.structuredFeeling}`
        : '';
      lines.push(`${icon} ${dayLabel}  ${w.title}  ${w.durationMins} min · ${w.tss} TSS${rpeTag}${feelingTag}`);
    }
  }

  lines.push('', `Progress: ${stats.completedCount} of ${stats.totalSessions} sessions · ${stats.earnedTSS} of ${stats.totalTSS} TSS earned`);

  // Average RPE summary when there's meaningful data
  if (summary.avgRpe !== null && summary.ratedCount >= 2) {
    lines.push(`Average RPE this week: ${summary.avgRpe.toFixed(1)} across ${summary.ratedCount} rated sessions`);
  }

  if (summary.fatiguePattern.fatigued) {
    lines.push('', `⚠️ ${summary.fatiguePattern.reason} Consider protecting your next recovery window.`);
  }

  if (stats.hardestRemaining) {
    lines.push('', `Key session still to go: ${stats.hardestRemaining.title}`);
    lines.push(stats.hardestRemaining.coachingObjective.split('.')[0] + '.');
  } else if (stats.remainingCount === 0 && stats.totalSessions > 0) {
    lines.push('', '🏆 You\'ve completed every session this week. Outstanding work.');
  }

  return lines.join('\n');
}

function handleWorkoutWhy(ctx: CoachContext, name: string): string {
  const { todayWorkout, profile } = ctx;

  if (!todayWorkout || todayWorkout.type === 'rest') {
    return `Today is a rest day, ${name}. Rest is prescribed, not optional — it\'s when muscles rebuild and the aerobic system consolidates the gains from hard sessions. Skipping rest to "do more" is one of the most common training mistakes.`;
  }

  const { title, type, coachingObjective, coachNotes, tss, durationMins } = todayWorkout;
  const goal     = profile?.goal ?? 'fitness';
  const tssLabel = tss < 40 ? 'light' : tss < 80 ? 'moderate' : tss < 120 ? 'solid' : 'high';

  return [
    `🧭 WHY ${title.toUpperCase()}`,
    '',
    `Physiological purpose: ${coachingObjective}`,
    '',
    `For your ${goal} goal, this session is about ${goalRationale(goal, type)}`,
    '',
    `Coach's note: ${coachNotes}`,
    '',
    `At ${durationMins} min and ~${tss} TSS, this is a ${tssLabel}-load session. Every workout in your plan earns its place — this one is no different.`,
  ].join('\n');
}

function handleSkipAdjust(ctx: CoachContext, name: string): string {
  const { todayWorkout, weekWorkouts, completedRides } = ctx;

  if (!todayWorkout || todayWorkout.type === 'rest') {
    return `Today is already a rest day, ${name} — you\'re all good!`;
  }

  // Week context for informed skip advice
  const stats    = computeWeekStats(weekWorkouts, completedRides);
  const wkRides  = getWeekRides(completedRides, weekWorkouts.map(w => w.id));
  const summary  = weekRideSummary(wkRides);
  const tssProgress = stats.totalTSS > 0 ? stats.earnedTSS / stats.totalTSS : 0;

  const lines: string[] = [
    `Life comes first, ${name}. Here\'s how to think about today\'s ${fmtWorkoutType(todayWorkout.type)}:`,
    '',
  ];

  // If fatigue pattern is detected, actively support the skip
  if (summary.fatiguePattern.fatigued) {
    lines.push(
      `⚠️ Honestly? Skipping today might be the right call. ${summary.fatiguePattern.reason}`,
      '',
      'Resting when your body is signalling overload is not failure — it\'s intelligent training. An extra rest day now prevents a forced week off later.',
    );
    lines.push('', 'Consistency over perfection, always.');
    return lines.join('\n');
  }

  if (todayWorkout.type === 'recovery') {
    lines.push('Today is a recovery ride — low stakes. Skipping it just means taking an extra rest day. Fitness cost: minimal.');
  } else if (todayWorkout.type === 'endurance') {
    lines.push(`Today is ${todayWorkout.durationMins} min of endurance (~${todayWorkout.tss} TSS). Even 30–40 min keeps the aerobic stimulus going. If that\'s not possible, one missed session won\'t derail your fitness — pick up the plan tomorrow.`);
  } else {
    // High-value session (tempo / threshold / vo2max)
    lines.push(`Today is ${fmtWorkoutType(todayWorkout.type)} — a high-value session (${todayWorkout.durationMins} min · ~${todayWorkout.tss} TSS). These are the sessions that move the needle most.`);

    if (tssProgress >= 0.75) {
      // Rider has already banked most of the week's TSS — soften the message
      lines.push(
        '',
        `That said, you\'ve already banked ${stats.earnedTSS} of ${stats.totalTSS} TSS this week (${Math.round(tssProgress * 100)}%). Missing this one session won\'t derail the block — the base is already there.`,
      );
    } else {
      lines.push('', 'If you can\'t ride today, try to shift it to the next open slot this week. If that\'s not possible — it\'s one session. Fitness is built over months, not lost in a day.');
    }
  }

  lines.push('', 'Consistency over perfection, always.');
  return lines.join('\n');
}

function handleFtpZones(ctx: CoachContext): string {
  const ftpNum = sanitiseFTP(ctx.profile?.ftp);
  const z1 = wattsForZone(ZONES[0], ftpNum);
  const z2 = wattsForZone(ZONES[1], ftpNum);
  const z3 = wattsForZone(ZONES[2], ftpNum);
  const z4 = wattsForZone(ZONES[3], ftpNum);
  const z5 = wattsForZone(ZONES[4], ftpNum);
  return [
    `⚡ YOUR TRAINING ZONES — FTP: ${ftpNum}w`,
    '',
    `Z1 Recovery:   ${z1.lo}–${z1.hi}w  — active recovery, flush the legs`,
    `Z2 Endurance:  ${z2.lo}–${z2.hi}w  — aerobic base, the bulk of your training`,
    `Z3 Tempo:      ${z3.lo}–${z3.hi}w  — comfortably hard, lactate threshold`,
    `Z4 Threshold:  ${z4.lo}–${z4.hi}w  — FTP zone, where real fitness is forged`,
    `Z5 VO2max:     ${z5.lo}–${z5.hi}w  — aerobic ceiling, short all-out intervals`,
    '',
    'To retest: 20-min warm-up, then hold the highest average power you can sustain for 20 minutes. Multiply by 0.95 = your new FTP. Update in Settings → Update Profile and I\'ll rebuild your plan immediately.',
  ].join('\n');
}

// ── Coaching engine (replaces the old regex chatbot) ──────────────────────

function coachReply(message: string, ctx: CoachContext): string {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  const m    = message.toLowerCase();

  // ── Priority 1: Safety & wellbeing — always handled first, no plan context needed ──
  if (matchIntent.stress(m))
    return `${name}, I hear you. When life feels overwhelming, even getting on the bike — however briefly — can help. But I'd never push you to train through that. If you need to step back, step back. Riding should add to your life, not add pressure. What would feel manageable right now?`;

  if (matchIntent.lowMotivation(m))
    return `That feeling is completely normal, ${name} — every rider has weeks like this. You don't need to feel motivated to go; motivation often follows action. Try a short, easy ride with no goals. Just turn the pedals. If you still want to stop after 10 minutes, stop. No guilt.`;

  if (matchIntent.mentalHealth(m) || matchIntent.mood(m))
    return `Thank you for sharing that with me, ${name}. Cycling can be genuinely powerful for mental wellbeing — the rhythm, the fresh air, the sense of control. I'll keep your plan gentle on the hard days. You don't have to earn rest, and you never have to train when you're struggling. I'm always here.`;

  if (matchIntent.cycle(m))
    return `Your cycle is real training data, ${name}. In the follicular phase (week 1–2) you'll often feel stronger and recover faster — ideal for harder sessions. Around ovulation, energy peaks. In the luteal phase (week 3–4) and during your period, fatigue and lower perceived-effort threshold are both normal. The most important thing: listen to your body, not your ego.`;

  if (matchIntent.injury(m))
    return `Don't push through pain, ${name}. Sharp or localised pain means take the day off — rest is training, not failure. If it persists, please see a physio. Where does it hurt? I can help you think through whether to modify or take a full rest day.`;

  // ── Priority 2: Plan-aware intents — use full CoachContext ────────────
  if (matchIntent.preBriefing(m))    return handlePreRideBriefing(ctx, name);
  if (matchIntent.postRide(m))       return handlePostRideDebrief(ctx, name, m);
  if (matchIntent.fatigueIllness(m)) return handleFatigueIllness(ctx, name, m);
  if (matchIntent.weekOverview(m))   return handleWeekOverview(ctx, name);
  if (matchIntent.workoutWhy(m))     return handleWorkoutWhy(ctx, name);
  if (matchIntent.skipAdjust(m))     return handleSkipAdjust(ctx, name);
  if (matchIntent.greeting(m))       return handleGreeting(ctx, name);

  // ── Priority 3: Knowledge & zone queries ──────────────────────────────
  if (matchIntent.ftpZones(m))       return handleFtpZones(ctx);

  if (matchIntent.zone2(m))
    return `Zone 2 is the backbone of endurance fitness, ${name}. It builds mitochondrial density and fat oxidation — the aerobic base everything else sits on. Most riders go too hard on easy days and pay for it on hard days. Keep it genuinely easy: you should be able to hold a full conversation without effort.`;

  if (matchIntent.nutrition(m)) {
    const { todayWorkout } = ctx;
    const lines = ['Fuelling right is as important as the training itself.'];
    if (todayWorkout?.nutritionNotes) {
      lines.push('', `For today\'s ${todayWorkout.title}: ${todayWorkout.nutritionNotes}`);
    }
    lines.push('', 'General rules: under 90 min you can often ride without mid-session fuel. Longer: 30–60 g carbs/hr. Post-ride: protein + carbs within 45 min for optimal recovery.');
    return lines.join('\n');
  }

  if (matchIntent.sleep(m))
    return `Sleep is the most powerful recovery tool you have, ${name}. 7–9 hours. If life is disrupting that, I'll reduce training load — tired muscles don't adapt well. Protect your sleep window like a training session.`;

  if (matchIntent.cadence(m))
    return `Cadence is a tool. Higher rpm (90–100) reduces muscular stress and improves cardiovascular efficiency. Lower (70–80) builds strength endurance. Your prescribed intervals include cadence targets — stick to them for the intended stimulus.`;

  if (matchIntent.zwift(m))
    return `${ctx.profile?.zwiftUser ? 'As a Zwift rider you know this: ' : ''}Indoor training is incredibly efficient — no coasting, no traffic, just the work. Calibrate your trainer regularly. Your FTP on file is ${sanitiseFTP(ctx.profile?.ftp)}w — make sure your Zwift FTP matches.`;

  if (matchIntent.raceGoal(m)) {
    const target = ctx.profile?.targetEvent;
    return `${target ? `Your target is ${target}. ` : ''}Every session — even the easy ones — is building toward that goal. Endurance base, threshold work, recovery rides: they\'re all part of the same plan. Trust the structure and stay consistent.`;
  }

  if (matchIntent.weightBody(m))
    return `Fuelling well on training days matters more than cutting back, ${name}. Prioritise protein, complex carbs around your rides, and plenty of vegetables. Body composition improves as fitness builds — fuel the work, and the rest follows naturally.`;

  if (matchIntent.busy(m))
    return `You're doing a lot, ${name}. Your plan is built around your real life — not an idealised version of it. Short sessions still count. Imperfect consistency beats perfect inconsistency every time.`;

  // ── Priority 4: Fallback — lightly plan-aware ─────────────────────────
  const { todayWorkout } = ctx;
  const defaults = [
    `Consistency is the most underrated variable, ${name}. Show up for the easy days, give the hard days what you have, and let recovery do the rest. Fitness follows.`,
    todayWorkout && todayWorkout.type !== 'rest'
      ? `Looking at your plan, you have ${workoutOneLiner(todayWorkout)} today. Every session has a purpose — trust the structure.`
      : 'Every session has a purpose — even the easy ones are building your engine. Trust the plan.',
    `I'm tracking your training load closely, ${name}. Keep communicating — the more context I have, the better I can tune your plan. How's your sleep been lately?`,
    `${name}, you're building something real. Fitness isn't linear — there will be hard weeks and breakthrough weeks. Stay patient with the process.`,
    `Remember why you started, ${name}. Whether it's performance, wellbeing, or just time for yourself — it all counts. I'm here for all of it.`,
  ];
  return defaults[Math.floor(Math.random() * defaults.length)];
}

// ── Storage key helpers ───────────────────────────────────────────────────

/** User-scoped AsyncStorage key — all rider data is namespaced by Supabase user id */
function sk(userId: string, name: string): string {
  return `${name}_${userId}`;
}

/**
 * One-time migration: if legacy flat keys exist (pre-Supabase) and the
 * user-scoped keys are empty, move the data over and delete the old keys.
 */
async function migrateLegacyKeys(userId: string): Promise<void> {
  const legacyKeys = ['profile', 'workouts', 'completedRides', 'chatMessages'];
  const scopedKeys = legacyKeys.map(k => sk(userId, k));

  const [legacyValues, scopedValues] = await Promise.all([
    AsyncStorage.multiGet(legacyKeys),
    AsyncStorage.multiGet(scopedKeys),
  ]);

  const writes: [string, string][] = [];
  const deletes: string[] = [];

  legacyValues.forEach(([legacyKey, legacyVal], i) => {
    const [, scopedVal] = scopedValues[i];
    if (legacyVal && !scopedVal) {
      writes.push([scopedKeys[i], legacyVal]);
      deletes.push(legacyKey);
    }
  });

  if (writes.length) await AsyncStorage.multiSet(writes);
  if (deletes.length) await AsyncStorage.multiRemove(deletes);
}

// ── Provider ──────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isCoachTyping, setIsCoachTyping] = useState(false);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [completedRides, setCompletedRides] = useState<CompletedRide[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [todayCheckin, setTodayCheckin] = useState<DailyCheckin | null>(null);
  const [pendingProposal, setPendingProposal] = useState<ProposedWorkoutChange | null>(null);

  // C-5: ref for the coach-reply timer so it can be cancelled on unmount/logout
  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Load all user data from AsyncStorage given a confirmed user id */
  async function loadUserData(userId: string): Promise<void> {
    await migrateLegacyKeys(userId);
    // C-2: replace silent catch — surface storage/parse errors to the user
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const [prof, wkts, rides, msgs, rawCheckin] = await Promise.all([
        AsyncStorage.getItem(sk(userId, 'profile')),
        AsyncStorage.getItem(sk(userId, 'workouts')),
        AsyncStorage.getItem(sk(userId, 'completedRides')),
        AsyncStorage.getItem(sk(userId, 'chatMessages')),
        AsyncStorage.getItem(`checkin-${userId}-${todayStr}`),
      ]);

      const parsedProfile: RiderProfile | null = prof ? JSON.parse(prof) : null;
      let loadedWorkouts: Workout[] = wkts ? JSON.parse(wkts) : [];
      const loadedRides: CompletedRide[] = rides ? JSON.parse(rides) : [];
      const parsedCheckin = parseStoredCheckin(rawCheckin, todayStr);

      if (parsedProfile) {
        // Roll plan forward if current week or (Thu+) next week are missing
        const refreshed = refreshPlanIfNeeded(parsedProfile, loadedWorkouts);
        if (refreshed) {
          loadedWorkouts = refreshed;
          await AsyncStorage.setItem(sk(userId, 'workouts'), JSON.stringify(refreshed));
        }
      }

      setProfile(parsedProfile);
      setWorkouts(loadedWorkouts);
      setCompletedRides(loadedRides);
      if (msgs) setChatMessages(JSON.parse(msgs));
      setTodayCheckin(parsedCheckin);
      setPendingProposal(null);
    } catch (err) {
      // C-2: do not silently swallow — show a recoverable error message
      console.error('[DAG] loadUserData failed:', err);
      Alert.alert(
        'Data Load Error',
        'We had trouble loading your training data. Please restart the app. If this keeps happening, contact support.',
        [{ text: 'OK' }]
      );
      // Leave state as empty rather than partially hydrated
    }
  }

  /** Clear all in-memory state — called on sign-out and account deletion */
  function clearUserData(): void {
    setProfile(null);
    setWorkouts([]);
    setCompletedRides([]);
    setChatMessages([]);
    setTodayCheckin(null);
    setPendingProposal(null);
  }

  // Subscribe to Supabase auth state — fires on startup (INITIAL_SESSION)
  // and on every sign-in / sign-out thereafter.
  useEffect(() => {
    if (!isSupabaseConfigured) {
      // Credentials not yet set — app renders unauthenticated but doesn't crash.
      setIsLoading(false);
      return;
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        // C-1: wrap entire async callback in try/catch/finally so that
        // setIsLoading(false) ALWAYS fires — no more infinite loading spinner.
        try {
          if (event === 'PASSWORD_RECOVERY') {
            setUser(session?.user ?? null);
            setIsPasswordRecovery(true);
            return; // finally block still fires
          }

          const currentUser = session?.user ?? null;
          setUser(currentUser);
          setIsPasswordRecovery(false);

          if (currentUser) {
            await loadUserData(currentUser.id);
          } else {
            clearUserData();
          }
        } catch (err) {
          // Unexpected auth-state error — log and fall through to finally
          console.error('[DAG] onAuthStateChange error:', err);
        } finally {
          // C-1: guaranteed to run — clears the loading spinner in all paths
          setIsLoading(false);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
      // C-5: cancel any pending coach reply when the provider unmounts
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    };
  }, []);

  // C-6: logout clears local state in a finally block regardless of whether
  // the Supabase sign-out network call succeeds — user is always signed out locally.
  async function logout() {
    // C-5: cancel any in-flight coach reply timer before signing out
    if (replyTimerRef.current) {
      clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    try {
      if (isSupabaseConfigured) await supabase.auth.signOut();
    } catch (err) {
      console.error('[DAG] signOut error:', err);
    } finally {
      // Always clear local state — user must re-authenticate to see data
      setUser(null);
      clearUserData();
    }
  }

  // C-9: delete all user data from local storage then sign out.
  // Full server-side account deletion (via Supabase admin API) is a follow-up
  // that requires a backend endpoint with the service-role key.
  async function deleteAccount() {
    if (!user) return;
    const userId = user.id;
    // C-5: cancel any pending coach reply
    if (replyTimerRef.current) {
      clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    try {
      // Purge all user-scoped AsyncStorage keys
      const scopedKeys = ['profile', 'workouts', 'completedRides', 'chatMessages']
        .map(k => sk(userId, k));
      await AsyncStorage.multiRemove(scopedKeys);

      // Also remove check-in keys (both legacy global and new user-scoped formats)
      try {
        const allKeys = await AsyncStorage.getAllKeys();
        const checkinKeys = allKeys.filter(
          k => k.startsWith(`checkin-${userId}-`) || /^checkin-\d{4}-\d{2}-\d{2}$/.test(k)
        );
        if (checkinKeys.length) await AsyncStorage.multiRemove(checkinKeys);
      } catch (_) { /* best-effort checkin cleanup */ }

      // Sign out from Supabase (revokes the session token)
      if (isSupabaseConfigured) await supabase.auth.signOut();
    } catch (err) {
      console.error('[DAG] deleteAccount error:', err);
    } finally {
      setUser(null);
      clearUserData();
    }
  }

  function clearPasswordRecovery() {
    setIsPasswordRecovery(false);
  }

  async function saveProfile(p: RiderProfile) {
    if (!user) return;

    // ── 1. Compute workouts synchronously (no awaits needed) ─────────────────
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

    // ── 2. Update React state in one synchronous batch ────────────────────────
    // Both setProfile and setWorkouts must fire before the first await so React
    // batches them into a single re-render.  AuthGate fires on that render,
    // sees profile≠null, and navigates to /(tabs) — at which point workouts is
    // already populated.
    setProfile(p);
    setWorkouts(all);

    // ── 3. Persist to AsyncStorage ────────────────────────────────────────────
    await AsyncStorage.setItem(sk(user.id, 'profile'), JSON.stringify(p));
    await AsyncStorage.setItem(sk(user.id, 'workouts'), JSON.stringify(all));
  }

  function isRideCompleted(workoutId: string) {
    return completedRides.some(r => r.workoutId === workoutId);
  }

  async function completeRide(
    workoutId: string,
    feeling: string,
    notes: string,
    rpe: number,
    structuredFeeling: string,
    metrics?: RideMetricsInput,
  ) {
    if (!user) return;
    const todayStr = new Date().toISOString().split('T')[0];
    const linked = workouts.find(w => w.id === workoutId);
    const rideDate = linked?.date ?? todayStr;
    const dur = metrics?.durationMins ?? linked?.durationMins;
    const ride: CompletedRide = {
      id: `ride-${rideDate}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      workoutId,
      date: rideDate,
      title: linked?.title,
      type: linked?.type,
      durationMins: dur,
      distanceKm: metrics?.distanceKm,
      avgPowerWatts: metrics?.avgPowerWatts,
      avgHeartRate: metrics?.avgHeartRate,
      tss: metrics?.tss ?? linked?.tss ?? (dur ? estimateTssFromRide(dur, rpe) : undefined),
      feeling,
      notes,
      rpe,
      structuredFeeling,
      source: 'planned',
      updatedAt: Date.now(),
    };
    const updated = [...completedRides, ride];
    setCompletedRides(updated);
    await AsyncStorage.setItem(sk(user.id, 'completedRides'), JSON.stringify(updated));

    // Evaluate whether upcoming uncompleted sessions should be eased (proposal only — never auto-applied)
    const proposal = generatePostRideProposal({
      today: todayStr,
      completedRide: ride,
      upcomingWorkouts: workouts,
      completedRides: updated,
      profile,
    });
    if (proposal) {
      setPendingProposal(proposal);
    }
  }

  /**
   * Manually log a historical or extra ride on any date (supports multiple rides per day).
   * Never alters existing planned workouts or previously logged rides.
   */
  async function logHistoricalRide(input: ManualRideInput) {
    if (!user) return;
    const rideId = `manual-${input.date}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const tss = input.tss ?? (input.durationMins ? estimateTssFromRide(input.durationMins, input.rpe) : undefined);
    const ride: CompletedRide = {
      id: rideId,
      workoutId: rideId,
      date: input.date,
      title: input.title.trim() || `${input.type.charAt(0).toUpperCase() + input.type.slice(1)} Ride`,
      type: input.type,
      durationMins: input.durationMins,
      distanceKm: input.distanceKm,
      avgPowerWatts: input.avgPowerWatts,
      avgHeartRate: input.avgHeartRate,
      tss,
      feeling: input.structuredFeeling,
      notes: input.notes.trim(),
      rpe: input.rpe,
      structuredFeeling: input.structuredFeeling,
      source: 'manual',
      updatedAt: Date.now(),
    };
    const updated = [...completedRides, ride];
    setCompletedRides(updated);
    await AsyncStorage.setItem(sk(user.id, 'completedRides'), JSON.stringify(updated));

    // If logged for today, check if upcoming hard sessions warrant a post-ride proposal
    const todayStr = new Date().toISOString().split('T')[0];
    if (input.date === todayStr) {
      const proposal = generatePostRideProposal({
        today: todayStr,
        completedRide: ride,
        upcomingWorkouts: workouts,
        completedRides: updated,
        profile,
      });
      if (proposal) setPendingProposal(proposal);
    }
  }

  /**
   * Reschedule a future uncompleted workout to another future uncompleted date.
   * Preserves all completed rides and historical records.
   */
  async function rescheduleWorkout(
    fromDate: string,
    toDate: string,
  ): Promise<{ ok: boolean; error?: string }> {
    if (!user) return { ok: false, error: 'Not signed in.' };
    const todayStr = new Date().toISOString().split('T')[0];
    const ftp = sanitiseFTP(profile?.ftp ?? '200');
    const goal = profile?.goal ?? 'fitness';

    const res = rescheduleFutureWorkout({
      workouts,
      completedRides,
      fromDate,
      toDate,
      todayStr,
      ftp,
      goal,
      buildWorkout,
    });
    if (!res.rescheduled) {
      return { ok: false, error: res.error };
    }
    setWorkouts(res.workouts);
    await AsyncStorage.setItem(sk(user.id, 'workouts'), JSON.stringify(res.workouts));
    return { ok: true };
  }

  function getRidesForDate(date: string): CompletedRide[] {
    return completedRides.filter(r => r.date === date);
  }

  async function saveDailyCheckin(checkin: DailyCheckin) {
    if (!user) return;
    const todayStr = checkin.date || new Date().toISOString().split('T')[0];
    const normalised: DailyCheckin = { ...checkin, date: todayStr, updatedAt: Date.now() };
    setTodayCheckin(normalised);
    await AsyncStorage.setItem(
      `checkin-${user.id}-${todayStr}`,
      JSON.stringify(normalised),
    ).catch(err => console.error('[DAG] checkin save error:', err));

    // Generate a confirmable proposal for today's workout if readiness/time/safeguards warrant it
    const todayDt = new Date();
    todayDt.setHours(0, 0, 0, 0);
    const thisMonday = getMondayOfWeek(todayDt);
    const nextMonday = new Date(thisMonday);
    nextMonday.setDate(thisMonday.getDate() + 7);
    const mondayStr = thisMonday.toISOString().split('T')[0];
    const nextMondayStr = nextMonday.toISOString().split('T')[0];

    const proposal = generateAdaptiveProposal({
      today: todayStr,
      todayWorkout: workouts.find(w => w.date === todayStr) ?? null,
      weekWorkouts: workouts.filter(w => w.date >= mondayStr && w.date < nextMondayStr),
      completedRides,
      checkin: normalised,
      profile,
    });
    setPendingProposal(proposal);
  }

  async function clearDailyCheckin() {
    if (!user) return;
    const todayStr = new Date().toISOString().split('T')[0];
    setTodayCheckin(null);
    setPendingProposal(prev => (prev?.source === 'checkin' ? null : prev));
    await AsyncStorage.removeItem(`checkin-${user.id}-${todayStr}`).catch(
      err => console.error('[DAG] checkin clear error:', err)
    );
  }

  async function applyWorkoutProposal(
    proposal: ProposedWorkoutChange,
    chatMessageId?: string,
  ): Promise<boolean> {
    if (!user) return false;
    const userId = user.id;
    const todayStr = new Date().toISOString().split('T')[0];
    const ftp = sanitiseFTP(profile?.ftp ?? '200');
    const goal = profile?.goal ?? 'fitness';

    const result = applyProposedChange({
      workouts,
      completedRides,
      proposal,
      ftp,
      goal,
      today: todayStr,
      buildWorkout,
    });

    if (!result.applied) {
      if (result.error) {
        Alert.alert('Unable to apply change', result.error);
      }
      return false;
    }

    setWorkouts(result.workouts);
    await AsyncStorage.setItem(sk(userId, 'workouts'), JSON.stringify(result.workouts));

    // Mark pending home proposal as cleared
    setPendingProposal(prev => (prev?.id === proposal.id ? null : prev));

    // If originated from a chat message, mark its proposal accepted & persist
    if (chatMessageId) {
      setChatMessages(prev => {
        const updated = prev.map(m =>
          m.id === chatMessageId && m.proposedChange
            ? { ...m, proposedChange: { ...m.proposedChange, status: 'accepted' as const } }
            : m
        );
        AsyncStorage.setItem(sk(userId, 'chatMessages'), JSON.stringify(updated)).catch(
          err => console.error('[DAG] chat persist error:', err)
        );
        return updated;
      });
    }

    return true;
  }

  async function dismissWorkoutProposal(
    proposalId: string,
    chatMessageId?: string,
  ): Promise<void> {
    setPendingProposal(prev => (prev?.id === proposalId ? null : prev));
    if (chatMessageId && user) {
      const userId = user.id;
      setChatMessages(prev => {
        const updated = prev.map(m =>
          m.id === chatMessageId && m.proposedChange
            ? { ...m, proposedChange: { ...m.proposedChange, status: 'dismissed' as const } }
            : m
        );
        AsyncStorage.setItem(sk(userId, 'chatMessages'), JSON.stringify(updated)).catch(
          err => console.error('[DAG] chat persist error:', err)
        );
        return updated;
      });
    }
  }

  function getWorkoutForDate(date: string) {
    return workouts.find(w => w.date === date);
  }

  async function sendMessage(content: string) {
    if (!user) return;
    const userId = user.id; // capture before any async gaps

    // ── 1. Append user message immediately ──────────────────────────────────
    const uid = `${Date.now()}${Math.random().toString(36).substr(2, 6)}`;
    const userMsg: ChatMessage = { id: uid, role: 'user', content, timestamp: Date.now() };
    const withUser = [...chatMessages, userMsg];
    setChatMessages(withUser);
    await AsyncStorage.setItem(sk(userId, 'chatMessages'), JSON.stringify(withUser));

    // Cancel any stale pending timer (safety net)
    if (replyTimerRef.current) {
      clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }

    // ── 2. Show typing indicator ─────────────────────────────────────────────
    setIsCoachTyping(true);

    // ── 3. Assemble CoachContext from current state ──────────────────────────
    const today = new Date().toISOString().split('T')[0];
    const todayDt = new Date();
    todayDt.setHours(0, 0, 0, 0);
    const thisMonday  = getMondayOfWeek(todayDt);
    const nextMonday  = new Date(thisMonday);
    nextMonday.setDate(thisMonday.getDate() + 7);
    const mondayStr     = thisMonday.toISOString().split('T')[0];
    const nextMondayStr = nextMonday.toISOString().split('T')[0];

    const historySummary = buildCoachHistorySummary({
      workouts,
      completedRides,
      todayStr: today,
    });

    const ctx: CoachContext = {
      today,
      profile,
      todayWorkout: workouts.find(w => w.date === today) ?? null,
      weekWorkouts:  workouts.filter(w => w.date >= mondayStr && w.date < nextMondayStr),
      completedRides,
      recentChat: withUser.slice(-8),
      todayCheckin,
      historySummary,
    };

    // ── 4. Call AI Coach API; fall back to local rule engine if unavailable ──
    let replyContent: string;
    let proposedChange: ProposedWorkoutChange | undefined;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20_000);
    try {
      // Use env var for native/custom setups; fall back to relative path which
      // works in both the Replit dev preview and production (path-based routing
      // sends /api/* to the API server on the same domain).
      const apiBase = (process.env.EXPO_PUBLIC_API_URL ?? '').trim().replace(/\/$/, '');
      const coachUrl = apiBase ? `${apiBase}/api/coach` : '/api/coach';
      const res = await fetch(coachUrl, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ message: content, context: ctx }),
        signal:  controller.signal,
      });
      clearTimeout(timeoutId);
      if (!res.ok) throw new Error(`Coach API returned ${res.status}`);
      const json = (await res.json()) as {
        reply: string;
        proposedChange?: Omit<ProposedWorkoutChange, 'id' | 'createdAt' | 'status' | 'source'>;
      };
      if (typeof json.reply !== 'string' || !json.reply) throw new Error('Invalid reply shape');
      replyContent = json.reply;
      if (json.proposedChange) {
        proposedChange = {
          ...json.proposedChange,
          id: `coach-${today}-${Date.now()}`,
          createdAt: Date.now(),
          status: 'pending',
          source: 'coach',
        };
      }
    } catch (err) {
      clearTimeout(timeoutId);
      console.warn('[DAG] Coach API unavailable — using local fallback:', err);
      replyContent = coachReply(content, ctx);
      const localProposal = detectCoachProposalFromMessage({
        message: content,
        today,
        todayWorkout: ctx.todayWorkout,
        weekWorkouts: ctx.weekWorkouts,
        completedRides,
      });
      if (localProposal) {
        proposedChange = localProposal;
      }
    }

    // ── 5. Append coach reply and clear typing indicator ─────────────────────
    const cid = `${Date.now()}${Math.random().toString(36).substr(2, 6)}`;
    const coachMsg: ChatMessage = {
      id: cid,
      role: 'coach',
      content: replyContent,
      timestamp: Date.now(),
      ...(proposedChange ? { proposedChange } : {}),
    };
    setChatMessages(prev => {
      const updated = [...prev, coachMsg];
      AsyncStorage.setItem(sk(userId, 'chatMessages'), JSON.stringify(updated)).catch(
        err => console.error('[DAG] chat persist error:', err)
      );
      return updated;
    });
    setIsCoachTyping(false);
  }

  const isLoggedIn = user !== null;
  const email = user?.email ?? '';

  return (
    <AppContext.Provider value={{
      isLoading, isCoachTyping, isLoggedIn, isPasswordRecovery, email, user,
      profile, workouts, completedRides, chatMessages,
      todayCheckin, pendingProposal,
      logout, deleteAccount, clearPasswordRecovery, saveProfile,
      completeRide, logHistoricalRide, rescheduleWorkout, sendMessage,
      saveDailyCheckin, clearDailyCheckin,
      applyWorkoutProposal, dismissWorkoutProposal,
      isRideCompleted, getWorkoutForDate, getRidesForDate,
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
