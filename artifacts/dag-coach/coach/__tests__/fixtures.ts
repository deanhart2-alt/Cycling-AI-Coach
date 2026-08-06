/**
 * Test fixtures for the coaching engine.
 * buildMockContext creates a fully populated CoachContext with sensible defaults.
 * Override individual fields for the behaviour you're testing.
 */

import type { CoachContext } from '../types';
import type { Workout, RiderProfile, CompletedRide } from '../../types/training';

export const MOCK_PROFILE: RiderProfile = {
  id:                    'test-user-1',
  name:                  'Alex',
  age:                   '35',
  sex:                   'prefer not to say',
  weight:                '70',
  weightUnit:            'kg',
  ftp:                   '250',
  trainingBackground:    'intermediate',
  goal:                  'faster',
  targetEvent:           'Local crit series',
  weeklyHours:           '8',
  daysAvailable:         ['Monday', 'Wednesday', 'Friday', 'Saturday'],
  workPattern:           'office',
  familyResponsibilities: 'none',
  bestTimeOfDay:         'morning',
  interruptionFrequency: 'rarely',
  indoorOnly:            false,
  zwiftUser:             true,
};

export function buildMockWorkout(overrides: Partial<Workout> = {}): Workout {
  return {
    id:               'workout-1',
    date:             '2026-08-06',
    title:            'FTP Builder',
    type:             'threshold',
    durationMins:     75,
    tss:              72,
    coachNotes:       'The key session. Hold the power when it gets uncomfortable.',
    coachingObjective:'FTP development — raise your one-hour power ceiling.',
    warmup: {
      label: 'Warm-up', durationMins: 15,
      wattsMin: 138, wattsMax: 190, cadenceMin: 85, cadenceMax: 95,
      isRecovery: false, description: 'Easy build',
    },
    intervals: [
      {
        label: 'Threshold Block', durationMins: 12,
        wattsMin: 228, wattsMax: 264, cadenceMin: 85, cadenceMax: 95,
        isRecovery: false, description: 'Hold FTP',
      },
      {
        label: 'Recovery', durationMins: 5,
        wattsMin: 138, wattsMax: 190, cadenceMin: 85, cadenceMax: 95,
        isRecovery: true, description: 'Easy spin',
      },
    ],
    cooldown: {
      label: 'Cool-down', durationMins: 10,
      wattsMin: 100, wattsMax: 138, cadenceMin: 80, cadenceMax: 90,
      isRecovery: false, description: 'Easy flush',
    },
    nutritionNotes:  'Have a small carb snack 30–60 min before.',
    recoveryAdvice:  'Protein + carbs within 45 minutes. Legs up.',
    estimatedIF:     0.95,
    ...overrides,
  };
}

export function buildMockContext(overrides: Partial<CoachContext> = {}): CoachContext {
  const today = '2026-08-06';
  const todayWorkout = buildMockWorkout({ date: today });

  const weekWorkouts: Workout[] = [
    buildMockWorkout({ id: 'w-mon', date: '2026-08-03', type: 'endurance', title: 'Endurance Base', tss: 58, durationMins: 70 }),
    buildMockWorkout({ id: 'w-wed', date: '2026-08-05', type: 'recovery',  title: 'Recovery Spin', tss: 15, durationMins: 30 }),
    todayWorkout,
    buildMockWorkout({ id: 'w-sat', date: '2026-08-08', type: 'endurance', title: 'Long Ride',     tss: 90, durationMins: 110 }),
  ];

  return {
    today,
    profile:       MOCK_PROFILE,
    todayWorkout,
    weekWorkouts,
    completedRides: [],
    recentChat:    [],
    ...overrides,
  };
}

export function buildCompletedRide(workoutId: string): CompletedRide {
  return { workoutId, date: '2026-08-06', feeling: 'good', notes: '' };
}
