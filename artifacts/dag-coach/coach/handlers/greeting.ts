import { workoutOneLiner } from '../format';
import type { CoachHandler } from '../types';

export const handleGreeting: CoachHandler = (ctx, _message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  const { todayWorkout } = ctx;

  if (!todayWorkout || todayWorkout.type === 'rest') {
    return `Hey ${name}! Rest day today — your body is doing the real work right now. Ask me about your training zones, your week, or anything on your mind.`;
  }
  return `Hey ${name}! You've got ${workoutOneLiner(todayWorkout)} on the plan today. Ask me for a pre-ride briefing, or ask why this session was prescribed — I'm here.`;
};
