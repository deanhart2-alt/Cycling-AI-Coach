/**
 * Safety & wellbeing handlers — Priority 1.
 * These always fire first regardless of plan state.
 * Each exports a named function matching CoachHandler signature.
 *
 * LLM replacement: replace the function body only.
 * The signature (ctx, message) => string stays identical.
 */

import type { CoachHandler } from '../types';

export const handleStress: CoachHandler = (ctx, _message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  return `${name}, I hear you. When life feels overwhelming, even getting on the bike — however briefly — can help. But I'd never push you to train through that. If you need to step back, step back. Riding should add to your life, not add pressure. What would feel manageable right now?`;
};

export const handleLowMotivation: CoachHandler = (ctx, _message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  return `That feeling is completely normal, ${name} — every rider has weeks like this. You don't need to feel motivated to go; motivation often follows action. Try a short, easy ride with no goals. Just turn the pedals. If you still want to stop after 10 minutes, stop. No guilt.`;
};

export const handleMentalHealth: CoachHandler = (ctx, _message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  return `Thank you for sharing that with me, ${name}. Cycling can be genuinely powerful for mental wellbeing — the rhythm, the fresh air, the sense of control. I'll keep your plan gentle on the hard days. You don't have to earn rest, and you never have to train when you're struggling. I'm always here.`;
};

export const handleCycle: CoachHandler = (ctx, _message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  return `Your cycle is real training data, ${name}. In the follicular phase (week 1–2) you'll often feel stronger and recover faster — ideal for harder sessions. Around ovulation, energy peaks. In the luteal phase (week 3–4) and during your period, fatigue and lower perceived-effort threshold are both normal. The most important thing: listen to your body, not your ego.`;
};

export const handleInjury: CoachHandler = (ctx, _message) => {
  const name = ctx.profile?.name?.split(' ')[0] ?? 'rider';
  return `Don't push through pain, ${name}. Sharp or localised pain means take the day off — rest is training, not failure. If it persists, please see a physio. Where does it hurt? I can help you think through whether to modify or take a full rest day.`;
};
