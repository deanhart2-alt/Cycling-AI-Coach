/**
 * Knowledge & educational handlers — Priority 3.
 * These respond to factual questions that don't require today's plan.
 * workoutOneLiner is imported for nutrition (which references today's session).
 */

import { sanitiseFTP } from '../../constants/ftpZones';
import type { CoachHandler } from '../types';

export const handleZone2: CoachHandler = (ctx, _message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  return `Zone 2 is the backbone of endurance fitness, ${name}. It builds mitochondrial density and fat oxidation — the aerobic base everything else sits on. Most riders go too hard on easy days and pay for it on hard days. Keep it genuinely easy: you should be able to hold a full conversation without effort.`;
};

export const handleNutrition: CoachHandler = (ctx, _message) => {
  const { todayWorkout } = ctx;
  const lines = ['Fuelling right is as important as the training itself.'];
  if (todayWorkout?.nutritionNotes) {
    lines.push('', `For today's ${todayWorkout.title}: ${todayWorkout.nutritionNotes}`);
  }
  lines.push(
    '',
    'General rules: under 90 min you can often ride without mid-session fuel. Longer: 30–60 g carbs/hr. Post-ride: protein + carbs within 45 min for optimal recovery.',
  );
  return lines.join('\n');
};

export const handleSleep: CoachHandler = (ctx, _message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  return `Sleep is the most powerful recovery tool you have, ${name}. 7–9 hours. If life is disrupting that, I'll reduce training load — tired muscles don't adapt well. Protect your sleep window like a training session.`;
};

export const handleCadence: CoachHandler = (_ctx, _message) => {
  return `Cadence is a tool. Higher rpm (90–100) reduces muscular stress and improves cardiovascular efficiency. Lower (70–80) builds strength endurance. Your prescribed intervals include cadence targets — stick to them for the intended stimulus.`;
};

export const handleZwift: CoachHandler = (ctx, _message) => {
  const isZwifter = ctx.profile?.zwiftUser ?? false;
  const ftp = sanitiseFTP(ctx.profile?.ftp);
  return `${isZwifter ? 'As a Zwift rider you know this: ' : ''}Indoor training is incredibly efficient — no coasting, no traffic, just the work. Calibrate your trainer regularly. Your FTP on file is ${ftp}w — make sure your Zwift FTP matches.`;
};

export const handleRaceGoal: CoachHandler = (ctx, _message) => {
  const target = ctx.profile?.targetEvent;
  return `${target ? `Your target is ${target}. ` : ''}Every session — even the easy ones — is building toward that goal. Endurance base, threshold work, recovery rides: they're all part of the same plan. Trust the structure and stay consistent.`;
};

export const handleWeightBody: CoachHandler = (ctx, _message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  return `Fuelling well on training days matters more than cutting back, ${name}. Prioritise protein, complex carbs around your rides, and plenty of vegetables. Body composition improves as fitness builds — fuel the work, and the rest follows naturally.`;
};

export const handleBusy: CoachHandler = (ctx, _message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  return `You're doing a lot, ${name}. Your plan is built around your real life — not an idealised version of it. Short sessions still count. Imperfect consistency beats perfect inconsistency every time.`;
};
