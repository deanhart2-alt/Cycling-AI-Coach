/**
 * Public API for the coaching engine.
 *
 * getCoachReply(message, ctx)
 *   The single entry point. AppContext calls this; the UI never touches handlers directly.
 *
 * HANDLERS
 *   Exported registry (Record<Intent, CoachHandler>) so individual handlers can be
 *   replaced at runtime — e.g. to swap a rule-based handler for an LLM call:
 *
 *     import { HANDLERS } from '@/coach';
 *     HANDLERS['plan.preBriefing'] = async (ctx, msg) => {
 *       return await openai.chat({ system: buildSystemPrompt(ctx), user: msg });
 *     };
 *
 *   Nothing else in the codebase needs to change.
 *
 * detectIntent  — re-exported for callers that need the Intent string (e.g. analytics).
 * buildCoachContext — re-exported for AppContext.
 */

import { detectIntent } from './intents';
import { workoutOneLiner } from './format';
import { buildCoachContext } from './context';
import { sanitiseFTP } from '../constants/ftpZones';

import { handleStress, handleLowMotivation, handleMentalHealth, handleCycle, handleInjury } from './handlers/safety';
import { handleGreeting }          from './handlers/greeting';
import { handlePreRideBriefing }   from './handlers/preBriefing';
import { handlePostRideDebrief }   from './handlers/postRide';
import { handleFatigueIllness }    from './handlers/fatigue';
import { handleWeekOverview }      from './handlers/weekOverview';
import { handleWorkoutWhy }        from './handlers/workoutWhy';
import { handleSkipAdjust }        from './handlers/skipAdjust';
import { handleFtpZones }          from './handlers/ftpZones';
import {
  handleZone2, handleNutrition, handleSleep, handleCadence,
  handleZwift, handleRaceGoal, handleWeightBody, handleBusy,
} from './handlers/knowledge';

import type { Intent, CoachHandler, CoachContext } from './types';

export type { Intent, CoachHandler, CoachContext } from './types';
export type { WeekStats, BuildCoachContextInput } from './types';
export { buildCoachContext } from './context';
export { detectIntent } from './intents';
export { matchIntent } from './intents';
export { computeWeekStats, nextPlannedSession } from './analysis';

// ── Handler registry ──────────────────────────────────────────────────────────
//
// Swap any entry here to use an LLM provider for that intent.
// The caller (getCoachReply) is unchanged.

export const HANDLERS: Record<Intent, CoachHandler> = {
  // Safety
  'safety.stress':         handleStress,
  'safety.lowMotivation':  handleLowMotivation,
  'safety.mentalHealth':   handleMentalHealth,
  'safety.cycle':          handleCycle,
  'safety.injury':         handleInjury,

  // Plan-aware
  'plan.greeting':         handleGreeting,
  'plan.preBriefing':      handlePreRideBriefing,
  'plan.postRide':         handlePostRideDebrief,
  'plan.fatigue':          handleFatigueIllness,
  'plan.weekOverview':     handleWeekOverview,
  'plan.workoutWhy':       handleWorkoutWhy,
  'plan.skipAdjust':       handleSkipAdjust,

  // Knowledge
  'knowledge.ftpZones':    handleFtpZones,
  'knowledge.zone2':       handleZone2,
  'knowledge.nutrition':   handleNutrition,
  'knowledge.sleep':       handleSleep,
  'knowledge.cadence':     handleCadence,
  'knowledge.zwift':       handleZwift,
  'knowledge.race':        handleRaceGoal,
  'knowledge.weight':      handleWeightBody,
  'knowledge.busy':        handleBusy,

  // Fallback — lightly plan-aware
  'fallback': (ctx: CoachContext, _message: string): string => {
    const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
    const { todayWorkout } = ctx;
    const options = [
      `Consistency is the most underrated variable, ${name}. Show up for the easy days, give the hard days what you have, and let recovery do the rest. Fitness follows.`,
      todayWorkout && todayWorkout.type !== 'rest'
        ? `Looking at your plan, you have ${workoutOneLiner(todayWorkout)} today. Every session has a purpose — trust the structure.`
        : 'Every session has a purpose — even the easy ones are building your engine. Trust the plan.',
      `I'm tracking your training load closely, ${name}. Keep communicating — the more context I have, the better I can tune your plan. How's your sleep been lately?`,
      `${name}, you're building something real. Fitness isn't linear — there will be hard weeks and breakthrough weeks. Stay patient with the process.`,
      `Remember why you started, ${name}. Whether it's performance, wellbeing, or just time for yourself — it all counts. I'm here for all of it.`,
    ];
    return options[Math.floor(Math.random() * options.length)];
  },
};

// ── Public entry point ────────────────────────────────────────────────────────

/**
 * Produces a coaching reply for a user message given the assembled context.
 * Async signature so callers are ready for LLM handlers without code changes.
 */
export async function getCoachReply(
  message: string,
  ctx: CoachContext,
): Promise<string> {
  const intent  = detectIntent(message);
  const handler = HANDLERS[intent];
  return handler(ctx, message);
}

export { buildCoachContext as default };
