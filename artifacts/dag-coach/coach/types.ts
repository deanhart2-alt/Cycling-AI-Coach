/**
 * Coaching-engine–specific types.
 *
 * CoachHandler is the single interface every handler implements.
 * Swapping a rule-based handler for an LLM call requires only changing
 * the function body — the caller (coach/index.ts) never changes.
 */

import type {
  RiderProfile,
  Workout,
  CompletedRide,
  ChatMessage,
} from '../types/training';

// ── Context ──────────────────────────────────────────────────────────────────

/**
 * Full training snapshot assembled for every coaching reply.
 * Built by buildCoachContext() from raw AppContext state.
 */
export interface CoachContext {
  /** ISO date string 'YYYY-MM-DD' representing today */
  today: string;
  profile: RiderProfile | null;
  /** Today's planned workout — null on rest days or before first plan */
  todayWorkout: Workout | null;
  /** All workouts for the current Mon–Sun week */
  weekWorkouts: Workout[];
  /** All rides logged (lifetime) — used for "completed this week" detection */
  completedRides: CompletedRide[];
  /** Last 8 chat messages for lightweight session continuity */
  recentChat: ChatMessage[];
}

export interface BuildCoachContextInput {
  today: string;
  profile: RiderProfile | null;
  workouts: Workout[];
  completedRides: CompletedRide[];
  chatMessages: ChatMessage[];
}

// ── Week statistics ───────────────────────────────────────────────────────────

export interface WeekStats {
  totalSessions: number;
  completedCount: number;
  remainingCount: number;
  totalTSS: number;
  earnedTSS: number;
  /** Hardest non-completed session remaining this week, by intensity */
  hardestRemaining: Workout | null;
}

// ── Intent ────────────────────────────────────────────────────────────────────

/**
 * Every recognised coaching intent, dot-namespaced by group:
 *   safety.*     — wellbeing, always handled first, no plan context needed
 *   plan.*       — plan-aware responses using CoachContext
 *   knowledge.*  — factual / educational responses
 *   fallback     — catch-all
 */
export type Intent =
  // Safety & wellbeing (Priority 1)
  | 'safety.stress'
  | 'safety.lowMotivation'
  | 'safety.mentalHealth'
  | 'safety.cycle'
  | 'safety.injury'
  // Plan-aware (Priority 2)
  | 'plan.greeting'
  | 'plan.preBriefing'
  | 'plan.postRide'
  | 'plan.fatigue'
  | 'plan.weekOverview'
  | 'plan.workoutWhy'
  | 'plan.skipAdjust'
  // Knowledge & zones (Priority 3)
  | 'knowledge.ftpZones'
  | 'knowledge.zone2'
  | 'knowledge.nutrition'
  | 'knowledge.sleep'
  | 'knowledge.cadence'
  | 'knowledge.zwift'
  | 'knowledge.race'
  | 'knowledge.weight'
  | 'knowledge.busy'
  // Fallback (Priority 4)
  | 'fallback';

// ── Handler ───────────────────────────────────────────────────────────────────

/**
 * The single interface all coaching handlers implement.
 *
 * To replace with an LLM call, create a function with the same signature:
 *   async function llmHandler(ctx, message) { return await openai.chat(...) }
 * and register it in HANDLERS (coach/index.ts). Nothing else changes.
 *
 * Note: currently synchronous for performance. The registry in index.ts
 * wraps them as Promise<string> so callers are async-ready.
 */
export type CoachHandler = (ctx: CoachContext, message: string) => string;
