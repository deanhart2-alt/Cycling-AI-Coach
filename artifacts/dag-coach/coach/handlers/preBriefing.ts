import { workoutOneLiner } from '../format';
import { nextPlannedSession } from '../analysis';
import type { CoachHandler } from '../types';
import type { WorkoutType } from '../../types/training';

export const handlePreRideBriefing: CoachHandler = (ctx, _message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  const { todayWorkout, weekWorkouts, today } = ctx;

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

  const workingInts  = intervals.filter(i => !i.isRecovery);
  const recoveryInts = intervals.filter(i => i.isRecovery);

  const lines: string[] = [
    `📋 PRE-RIDE BRIEFING — ${title}`,
    `Duration: ${durationMins} min · Estimated TSS: ~${tss}`,
    '',
    `🎯 Objective: ${coachingObjective}`,
    '',
    `🔥 Warm-up (${warmup.durationMins} min): ${warmup.wattsMin}–${warmup.wattsMax}w @ ${warmup.cadenceMin}–${warmup.cadenceMax} rpm`,
  ];

  if (workingInts.length > 0) {
    const wi = workingInts[0];
    const ri = recoveryInts[0];
    const recStr = ri ? ` · Recovery: ${ri.durationMins} min @ ${ri.wattsMin}–${ri.wattsMax}w` : '';
    lines.push(
      `⚡ Intervals: ${workingInts.length} × ${wi.durationMins} min @ ${wi.wattsMin}–${wi.wattsMax}w (${wi.cadenceMin}–${wi.cadenceMax} rpm)${recStr}`,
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
};
