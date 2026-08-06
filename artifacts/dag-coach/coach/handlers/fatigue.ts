import { fmtWorkoutType } from '../format';
import { computeWeekStats } from '../analysis';
import type { CoachHandler } from '../types';

export const handleFatigueIllness: CoachHandler = (ctx, message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  const { todayWorkout, weekWorkouts, completedRides } = ctx;
  const m = message.toLowerCase();
  const isSick = /sick|\bill\b|illness|\bcold\b|fever|unwell/.test(m);

  const lines: string[] = [`${name}, fatigue is data — and I'm taking it seriously.`, ''];

  if (isSick) {
    lines.push(
      'If you\'re genuinely ill — fever, cold, or feeling unwell — the answer is always rest. Training while sick extends illness and risks your heart. No session is worth that.',
      '',
      'Rule of thumb: symptoms above the neck (runny nose, mild headache) → gentle exercise is usually fine. Symptoms below the neck (chest, stomach, whole-body fatigue) → full rest.',
      '',
      'I\'d recommend skipping today\'s session and picking the plan back up when you feel better. Two or three days off won\'t meaningfully affect your fitness.',
    );
  } else if (todayWorkout) {
    if (todayWorkout.type === 'rest') {
      lines.push('Good news — today is already a rest day. Your plan has already given you the right answer. Sleep well tonight and you\'ll be in a much better position tomorrow.');
    } else if (todayWorkout.type === 'recovery') {
      lines.push(
        'Today is a recovery ride — which may actually help. A 30–45 min very easy spin promotes circulation and speeds recovery.',
        'But if you\'re truly exhausted, treat it as a full rest day instead. No guilt either way.',
      );
    } else if (todayWorkout.type === 'endurance') {
      lines.push(
        `Today is a ${todayWorkout.durationMins}-min endurance ride (~${todayWorkout.tss} TSS).`,
        'My recommendation: cut it to 30–40 min at Zone 1–2 only, or take a full rest day.',
        'Don\'t push to complete the full session on tired legs — you won\'t get the intended adaptation.',
      );
    } else {
      lines.push(
        `Today was a ${fmtWorkoutType(todayWorkout.type)} — ${todayWorkout.durationMins} min · ~${todayWorkout.tss} TSS.`,
        'My recommendation: swap it for a 20–30 min easy recovery spin, or take a full rest day.',
        '',
        'A hard session on fatigued legs is counterproductive — you won\'t hit the power targets, you\'ll accumulate excess fatigue, and you risk the overreaching spiral. The smart play is recovery.',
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
};
