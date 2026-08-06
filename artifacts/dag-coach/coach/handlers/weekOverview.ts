import { workoutOneLiner } from '../format';
import { computeWeekStats } from '../analysis';
import type { CoachHandler } from '../types';

export const handleWeekOverview: CoachHandler = (ctx, _message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  const { weekWorkouts, today, completedRides } = ctx;

  if (weekWorkouts.length === 0) {
    return `${name}, your plan is loading — check the Planner tab or give it a moment.`;
  }

  const stats  = computeWeekStats(weekWorkouts, completedRides);
  const sorted = [...weekWorkouts].sort((a, b) => a.date.localeCompare(b.date));
  const lines: string[] = [`📅 THIS WEEK — ${name}`, ''];

  for (const w of sorted) {
    const isToday  = w.date === today;
    const dayLabel = new Date(`${w.date}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short' });
    const done     = completedRides.some(r => r.workoutId === w.id);
    const icon     = done ? '✅' : isToday ? '👉' : w.date < today ? '·' : '○';
    const label    = w.type === 'rest' ? 'Rest' : `${w.title}  ${w.durationMins} min · ${w.tss} TSS`;
    lines.push(`${icon} ${dayLabel}  ${label}`);
  }

  lines.push(
    '',
    `Progress: ${stats.completedCount} of ${stats.totalSessions} sessions · ${stats.earnedTSS} of ${stats.totalTSS} TSS earned`,
  );

  if (stats.hardestRemaining) {
    lines.push('', `Key session still to go: ${stats.hardestRemaining.title}`);
    lines.push(`${stats.hardestRemaining.coachingObjective.split('.')[0]}.`);
  } else if (stats.remainingCount === 0 && stats.totalSessions > 0) {
    lines.push('', '🏆 You\'ve completed every session this week. Outstanding work.');
  }

  return lines.join('\n');
};
