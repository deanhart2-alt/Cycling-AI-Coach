import { goalRationale } from '../format';
import type { CoachHandler } from '../types';

export const handleWorkoutWhy: CoachHandler = (ctx, _message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  const { todayWorkout, profile } = ctx;

  if (!todayWorkout || todayWorkout.type === 'rest') {
    return `Today is a rest day, ${name}. Rest is prescribed, not optional — it's when muscles rebuild and the aerobic system consolidates the gains from hard sessions. Skipping rest to "do more" is one of the most common training mistakes.`;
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
};
