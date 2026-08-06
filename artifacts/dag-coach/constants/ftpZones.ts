/**
 * DAG Coach — FTP Zone Engine  (Coggan 7-Zone Power Zone System)
 *
 * Single source of truth for every FTP-based calculation in the app.
 * Referenced by:
 *   • AppContext   — plan generation, workout builders, TSS calculation
 *   • onboarding   — FTP collection step, live zone preview
 *   • workout-details — zone colours / zone name lookup
 *   • AI coach     — zone-aware responses with rider's actual watt targets
 *   • settings     — FTP display
 *
 * ── Zone boundary method ─────────────────────────────────────────────────────
 * Coggan 7-zone system (Allen & Coggan, "Training and Racing with a Power Meter",
 * 2nd ed. 2010; revised TrainingPeaks WKO zone model).
 *
 * Boundaries are expressed as FRACTIONS of FTP (pLo inclusive, pHi exclusive).
 * A value of exactly 0.91 × FTP falls in Z4, not Z3.
 *
 *   Z1  Recovery           < 55% FTP
 *   Z2  Endurance         55–75% FTP
 *   Z3  Tempo             76–90% FTP
 *   Z4  Threshold         91–105% FTP  ← FTP ≈ middle of Z4
 *   Z5  VO2max           106–120% FTP
 *   Z6  Anaerobic Cap.   121–150% FTP
 *   Z7  Neuromuscular    > 150% FTP
 *
 * ── TSS formula ─────────────────────────────────────────────────────────────
 *   TSS = (duration_hours × IF² × 100)
 *   where IF = Intensity Factor = Normalised Power ÷ FTP
 *   Source: Coggan (2003) "Calculating TSS and NP", trainingpeaks.com
 */

// ── Zone definition ───────────────────────────────────────────────────────────

export interface ZoneDef {
  /** Short zone key — e.g. 'z2' */
  readonly key:         string;
  /** Zone number 1–7 */
  readonly number:      number;
  /** Display name — e.g. 'Endurance' */
  readonly name:        string;
  /** Lower power bound as fraction of FTP (inclusive) */
  readonly pLo:         number;
  /** Upper power bound as fraction of FTP (exclusive). Z7 uses 9.99 as sentinel. */
  readonly pHi:         number;
  /** Representative Intensity Factor — used for TSS estimation of typical session */
  readonly ifFactor:    number;
  /** Recommended cadence — lower bound (rpm) */
  readonly cadLo:       number;
  /** Recommended cadence — upper bound (rpm) */
  readonly cadHi:       number;
  /** One-line physiological purpose for display and coach responses */
  readonly description: string;
}

export const ZONES: readonly ZoneDef[] = [
  {
    key: 'z1', number: 1, name: 'Recovery',
    pLo: 0.00, pHi: 0.55, ifFactor: 0.50,
    cadLo: 75, cadHi: 90,
    description: 'Active recovery — promotes circulation and flushes metabolic waste without adding training stress.',
  },
  {
    key: 'z2', number: 2, name: 'Endurance',
    pLo: 0.55, pHi: 0.76, ifFactor: 0.65,
    cadLo: 85, cadHi: 95,
    description: 'Aerobic base — builds mitochondrial density, fat oxidation, and cardiovascular capacity.',
  },
  {
    key: 'z3', number: 3, name: 'Tempo',
    pLo: 0.76, pHi: 0.91, ifFactor: 0.83,
    cadLo: 88, cadHi: 95,
    description: 'Lactate threshold development — "comfortably hard"; raises sustainable power.',
  },
  {
    key: 'z4', number: 4, name: 'Threshold',
    pLo: 0.91, pHi: 1.06, ifFactor: 0.96,
    cadLo: 85, cadHi: 95,
    description: 'FTP development — one-hour power ceiling; the single most impactful training zone.',
  },
  {
    key: 'z5', number: 5, name: 'VO2max',
    pLo: 1.06, pHi: 1.21, ifFactor: 1.10,
    cadLo: 95, cadHi: 110,
    description: 'Aerobic ceiling — maximum oxygen delivery; 3–8 minute all-out intervals.',
  },
  {
    key: 'z6', number: 6, name: 'Anaerobic Capacity',
    pLo: 1.21, pHi: 1.51, ifFactor: 1.35,
    cadLo: 95, cadHi: 120,
    description: 'Anaerobic power — 30 second to 2 minute maximal efforts.',
  },
  {
    key: 'z7', number: 7, name: 'Neuromuscular Power',
    pLo: 1.51, pHi: 9.99, ifFactor: 1.75,
    cadLo: 100, cadHi: 130,
    description: 'Peak sprint power — maximum neuromuscular output, under 30 seconds.',
  },
] as const;

// ── FTP sanitisation ──────────────────────────────────────────────────────────

/**
 * Parse and clamp an FTP value to a realistic range.
 * Accepts string (from AsyncStorage / user input) or number.
 *
 * Bounds: 60 W (absolute floor for any measurable cycling output) to 600 W
 * (well above any realistic amateur/professional FTP).
 * Falls back to 200 W for missing or non-numeric input.
 */
export function sanitiseFTP(raw: number | string | undefined | null): number {
  if (raw === null || raw === undefined || raw === '') return 200;
  const n = typeof raw === 'string' ? parseInt(raw, 10) : Math.round(raw);
  if (!Number.isFinite(n) || n < 60)  return 60;
  if (n > 600) return 600;
  return n;
}

// ── Zone lookup ───────────────────────────────────────────────────────────────

/**
 * Return the zone a given power falls into, given the rider's FTP.
 * Returns Z1 for zero, negative, or invalid power/FTP.
 */
export function zoneForPower(watts: number, ftp: number): ZoneDef {
  if (ftp <= 0 || watts <= 0) return ZONES[0];
  const ratio = watts / ftp;
  return ZONES.find(z => ratio >= z.pLo && ratio < z.pHi) ?? ZONES[ZONES.length - 1];
}

/**
 * Return the inclusive watt range [lo, hi] for a zone at a given FTP.
 * Z7 hi is reported as ftp × 2.0 for display purposes.
 */
export function wattsForZone(zone: ZoneDef, ftp: number): { lo: number; hi: number } {
  const lo = Math.round(ftp * zone.pLo);
  const hi = zone.pHi >= 9
    ? Math.round(ftp * 2.0)        // Z7 open upper bound — cap at 2× FTP for display
    : Math.round(ftp * zone.pHi) - 1; // pHi is exclusive, so display max = pHi*ftp - 1
  return { lo, hi };
}

// ── TSS calculation ───────────────────────────────────────────────────────────

/**
 * Training Stress Score (Coggan formula).
 *
 *   TSS = (duration_hours × IF² × 100)
 *
 * @param durationMins   Session duration in minutes
 * @param intensityFactor  IF = normalised power ÷ FTP (dimensionless ratio)
 * @returns Rounded integer TSS value
 */
export function calcTSS(durationMins: number, intensityFactor: number): number {
  return Math.round((durationMins / 60) * intensityFactor * intensityFactor * 100);
}

// ── Interval builder ──────────────────────────────────────────────────────────

/**
 * Shape returned by mkInterval — matches WorkoutInterval in AppContext exactly
 * so they can be used interchangeably without casting.
 */
export interface IntervalSpec {
  label:        string;
  durationMins: number;
  wattsMin:     number;
  wattsMax:     number;
  cadenceMin:   number;
  cadenceMax:   number;
  isRecovery:   boolean;
  description:  string;
}

/**
 * Build a workout interval from %FTP bounds.
 *
 * @param pLo  Lower power bound as fraction of FTP  (e.g. 0.91 for 91%)
 * @param pHi  Upper power bound as fraction of FTP  (e.g. 1.05 for 105%)
 *
 * The description string should already contain the formatted watt range
 * using fmtWatts()/fmtPct() for consistency.
 */
export function mkInterval(
  label:        string,
  durationMins: number,
  ftp:          number,
  pLo:          number,
  pHi:          number,
  cadLo:        number,
  cadHi:        number,
  isRecovery:   boolean,
  description:  string
): IntervalSpec {
  return {
    label,
    durationMins,
    wattsMin:   Math.round(ftp * pLo),
    wattsMax:   Math.round(ftp * pHi),
    cadenceMin: cadLo,
    cadenceMax: cadHi,
    isRecovery,
    description,
  };
}

// ── Display helpers ───────────────────────────────────────────────────────────

/** "91–105% FTP" */
export function fmtPct(pLo: number, pHi: number): string {
  return `${Math.round(pLo * 100)}–${Math.round(pHi * 100)}% FTP`;
}

/** "182–210w" */
export function fmtWatts(lo: number, hi: number): string {
  return `${lo}–${hi}w`;
}

/** Full zone label: "Zone 4 — Threshold · 91–105% FTP · 182–210w" */
export function zoneFullLabel(zone: ZoneDef, ftp: number): string {
  const { lo, hi } = wattsForZone(zone, ftp);
  return `Zone ${zone.number} — ${zone.name} · ${fmtPct(zone.pLo, zone.pHi)} · ${fmtWatts(lo, hi)}`;
}

// ── Workout type → primary zone ───────────────────────────────────────────────

export type WorkoutType = 'recovery' | 'endurance' | 'tempo' | 'threshold' | 'vo2max' | 'rest';

/**
 * Maps each workout type to its primary training zone.
 * Used by workout-details for zone colour lookup and by the AI coach.
 */
export const WORKOUT_ZONE: Readonly<Record<WorkoutType, ZoneDef>> = {
  rest:      ZONES[0],   // Z1 (placeholder — rest has no power target)
  recovery:  ZONES[0],   // Z1  < 55% FTP
  endurance: ZONES[1],   // Z2  55–75% FTP
  tempo:     ZONES[2],   // Z3  76–90% FTP
  threshold: ZONES[3],   // Z4  91–105% FTP
  vo2max:    ZONES[4],   // Z5  106–120% FTP
};

// ── Validation utility ────────────────────────────────────────────────────────

/**
 * Generate a human-readable zone validation table for the given FTP values.
 *
 * Example output row for 200 W FTP:
 *   Z4 Threshold    | 91–105% FTP | 182–210w (at 200w) | TSS/hr = 92
 */
export function validateZones(ftpValues: number[]): string {
  const pad = (s: string, w: number) => s.padEnd(w);
  const lines: string[] = [
    '──────────────────────────────────────────────────────────────────────────────',
    'DAG Coach — FTP Zone Validation  (Coggan 7-Zone Power Zone System)',
    '──────────────────────────────────────────────────────────────────────────────',
    ['Zone'.padEnd(26), '% FTP'.padEnd(14), ...ftpValues.map(f => `${f}w FTP`.padEnd(14))].join(''),
    '──────────────────────────────────────────────────────────────────────────────',
  ];

  for (const zone of ZONES) {
    const pctCol = fmtPct(zone.pLo, zone.pHi).padEnd(14);
    const wattCols = ftpValues.map(ftp => {
      const { lo, hi } = wattsForZone(zone, ftp);
      const label = zone.pHi >= 9 ? `${lo}w+` : `${lo}–${hi}w`;
      return label.padEnd(14);
    });
    lines.push([`Z${zone.number} ${zone.name}`.padEnd(26), pctCol, ...wattCols].join(''));
  }

  lines.push('──────────────────────────────────────────────────────────────────────────────');
  lines.push('TSS per 60-min session at representative IF:');

  for (const zone of ZONES.slice(0, 5)) {
    const tss = calcTSS(60, zone.ifFactor);
    lines.push(
      `  Z${zone.number} ${zone.name.padEnd(22)} IF=${zone.ifFactor.toFixed(2)}  →  TSS = ${tss}/hr`
    );
  }

  lines.push('──────────────────────────────────────────────────────────────────────────────');
  lines.push('Formula: TSS = (duration_hours × IF² × 100)  [Coggan 2003]');
  return lines.join('\n');
}
