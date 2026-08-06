/**
 * Builds a CoachContext from raw AppContext state.
 * AppContext calls this once per sendMessage, then passes the result to getCoachReply.
 * No React imports — safe in tests.
 */

import { getMondayOfWeek, toDateStr } from '../utils/dates';
import type { BuildCoachContextInput, CoachContext } from './types';

export function buildCoachContext({
  today,
  profile,
  workouts,
  completedRides,
  chatMessages,
}: BuildCoachContextInput): CoachContext {
  // Compute the Mon–Sun window for the current week
  const todayDt    = new Date(`${today}T12:00:00`);
  const thisMonday = getMondayOfWeek(todayDt);
  const nextMonday = new Date(thisMonday);
  nextMonday.setDate(thisMonday.getDate() + 7);

  const mondayStr     = toDateStr(thisMonday);
  const nextMondayStr = toDateStr(nextMonday);

  return {
    today,
    profile,
    todayWorkout:
      workouts.find(w => w.date === today) ?? null,
    weekWorkouts:
      workouts.filter(w => w.date >= mondayStr && w.date < nextMondayStr),
    completedRides,
    recentChat: chatMessages.slice(-8),
  };
}
