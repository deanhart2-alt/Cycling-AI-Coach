import { fmtWorkoutType } from '../format';
import type { CoachHandler } from '../types';

export const handleSkipAdjust: CoachHandler = (ctx, _message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  const { todayWorkout } = ctx;

  if (!todayWorkout || todayWorkout.type === 'rest') {
    return `Today is already a rest day, ${name} — you're all good!`;
  }

  const lines: string[] = [
    `Life comes first, ${name}. Here's how to think about today's ${fmtWorkoutType(todayWorkout.type)}:`,
    '',
  ];

  if (todayWorkout.type === 'recovery') {
    lines.push('Today is a recovery ride — low stakes. Skipping it just means taking an extra rest day. Fitness cost: minimal.');
  } else if (todayWorkout.type === 'endurance') {
    lines.push(
      `Today is ${todayWorkout.durationMins} min of endurance (~${todayWorkout.tss} TSS). Even 30–40 min keeps the aerobic stimulus going. If that's not possible, one missed session won't derail your fitness — pick up the plan tomorrow.`,
    );
  } else {
    lines.push(
      `Today is ${fmtWorkoutType(todayWorkout.type)} — a high-value session (${todayWorkout.durationMins} min · ~${todayWorkout.tss} TSS). These are the sessions that move the needle most.`,
      '',
      'If you can\'t ride today, try to shift it to the next open slot this week. If that\'s not possible — it\'s one session. Fitness is built over months, not lost in a day.',
    );
  }

  lines.push('', 'Consistency over perfection, always.');
  return lines.join('\n');
};
