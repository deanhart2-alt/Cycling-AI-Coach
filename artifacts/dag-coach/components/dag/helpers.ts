/** Shared utility functions for the DAG design system. */

export function typeLabel(type: string): string {
  const map: Record<string, string> = {
    endurance:  'ENDURANCE',
    tempo:      'TEMPO',
    threshold:  'THRESHOLD',
    vo2max:     'VO₂MAX',
    recovery:   'RECOVERY',
    rest:       'REST',
  };
  return map[type] ?? type.toUpperCase();
}

export function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatTime(ts: number): string {
  const d   = new Date(ts);
  const h   = d.getHours();
  const m   = d.getMinutes().toString().padStart(2, '0');
  const ampm = h >= 12 ? 'pm' : 'am';
  const h12  = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${h12}:${m}${ampm}`;
}
