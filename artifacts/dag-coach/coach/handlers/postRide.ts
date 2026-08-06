import { workoutOneLiner } from '../format';
import { nextPlannedSession } from '../analysis';
import type { CoachHandler } from '../types';

export const handlePostRideDebrief: CoachHandler = (ctx, message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  const { todayWorkout, weekWorkouts, today } = ctx;
  const m = message.toLowerCase();

  const feltHard  = /hard|tough|struggled|brutal|difficult|heavy/.test(m);
  const feltGood  = /great|good|loved|amazing|strong|felt (?:strong|great|good)|enjoyed|fantastic/.test(m);
  const feltEasy  = /easy|felt easy|too easy|comfortable|cruised/.test(m);
  const feltTired = /tired|fatigue|exhausted/.test(m);

  const lines: string[] = [`Well done for getting it done, ${name}! 💪`];

  if (todayWorkout && todayWorkout.type !== 'rest') {
    lines.push('', `You completed: ${workoutOneLiner(todayWorkout)}`, '');

    if (feltHard) {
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

    if (todayWorkout.recoveryAdvice) {
      lines.push('', `🔄 Recovery: ${todayWorkout.recoveryAdvice}`);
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
};
