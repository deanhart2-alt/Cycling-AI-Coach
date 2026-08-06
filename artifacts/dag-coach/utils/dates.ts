/**
 * Date utilities shared between the plan-generation engine (AppContext)
 * and the coaching context builder (coach/context.ts).
 * No React / React Native imports — safe to use in Node.js tests.
 */

/** Returns the Monday of the ISO week containing `d`. */
export function getMondayOfWeek(d: Date): Date {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  const day = r.getDay();
  r.setDate(r.getDate() - (day === 0 ? 6 : day - 1));
  return r;
}

/** Returns 'YYYY-MM-DD' for a Date. */
export function toDateStr(d: Date): string {
  return d.toISOString().split('T')[0];
}
