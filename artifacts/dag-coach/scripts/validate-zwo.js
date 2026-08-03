#!/usr/bin/env node
/**
 * ZWO Spec Validator
 * ─────────────────
 * Generates sample workouts for every type, builds ZWO XML, then validates
 * each file against the Zwift workout specification.
 *
 * Rules checked:
 *  1. XML has required root element <workout_file>
 *  2. Required children: author, name, description, sportType, tags, workout
 *  3. sportType == "bike"
 *  4. <workout> contains at least one segment
 *  5. Segment types are Warmup, Cooldown, SteadyState, IntervalsT, FreeRide, Ramp
 *  6. Warmup/Cooldown: Duration > 0, PowerLow ≥ 0.001, PowerHigh ≥ 0.001
 *  7. SteadyState: Duration > 0, Power in [0.001, 2.5]
 *  8. IntervalsT: Repeat ≥ 1, On/OffDuration > 0, On/OffPower in [0.001, 2.5]
 *  9. FreeRide: Duration > 0
 * 10. Total workout duration > 0 seconds
 * 11. First segment is Warmup, last segment is Cooldown
 */

'use strict';

// ── Mirror the workout engine (same logic as AppContext.tsx) ───────────────

const GOAL_CONFIG = {
  wellbeing: { hardSessions: [],                    durationScale: 0.85, gentle: true  },
  fitness:   { hardSessions: ['tempo','threshold'], durationScale: 1.00, gentle: false },
  weightloss:{ hardSessions: ['tempo'],             durationScale: 1.20, gentle: true  },
  faster:    { hardSessions: ['threshold','vo2max'],durationScale: 1.00, gentle: false },
  sportive:  { hardSessions: ['tempo'],             durationScale: 1.15, gentle: false },
  race:      { hardSessions: ['threshold','vo2max','tempo'], durationScale: 1.00, gentle: false },
  return:    { hardSessions: [],                    durationScale: 0.70, gentle: true  },
};

const WORKOUT_TYPES = ['recovery','endurance','tempo','threshold','vo2max'];

function rnd(x) { return Math.round(x); }

function mkInterval(label, durationMins, ftp, pMin, pMax, cadMin, cadMax, isRecovery, description) {
  return {
    label, durationMins,
    wattsMin: rnd(ftp * pMin), wattsMax: rnd(ftp * pMax),
    cadenceMin: cadMin, cadenceMax: cadMax, isRecovery, description,
  };
}

function scaleDuration(base, type, goal) {
  const cfg = GOAL_CONFIG[goal] || GOAL_CONFIG.fitness;
  let scaled = base * cfg.durationScale;
  if (cfg.gentle && (type === 'endurance' || type === 'recovery')) scaled *= 0.9;
  return Math.max(20, Math.round(scaled / 5) * 5);
}

function buildWorkout(type, ftp, goalKey, durationMins) {
  const dur = durationMins ?? scaleDuration(60, type, goalKey);

  if (type === 'rest') {
    return { type, title: 'Rest Day', durationMins: 0, tss: 0, estimatedIF: 0,
      warmup: mkInterval('',0,ftp,0,0,0,0,false,''), cooldown: mkInterval('',0,ftp,0,0,0,0,false,''),
      intervals: [], coachNotes: '', nutritionNotes: '', recoveryAdvice: '' };
  }

  if (type === 'recovery') {
    const mainMins = Math.max(15, dur - 15);
    return {
      type, durationMins: dur, tss: rnd(dur * 0.35), estimatedIF: 0.60,
      title: 'Recovery Spin',
      coachNotes: 'Easy recovery ride.',
      nutritionNotes: 'Hydrate well.',
      recoveryAdvice: 'Rest after this.',
      warmup:   mkInterval('Easy Warm-Up', 5, ftp, 0.44, 0.55, 80, 90, false, 'Easy spin.'),
      cooldown: mkInterval('Cool-Down', 10, ftp, 0.44, 0.55, 80, 90, false, 'Wind down.'),
      intervals: [mkInterval('Recovery Ride', mainMins, ftp, 0.44, 0.55, 80, 90, false, 'Stay easy.')],
    };
  }

  if (type === 'endurance') {
    const mainMins = Math.max(30, dur - 20);
    return {
      type, durationMins: dur, tss: rnd(dur * 0.55), estimatedIF: 0.72,
      title: 'Aerobic Foundation',
      coachNotes: 'Zone 2 work.',
      nutritionNotes: 'Fuel every 45 min.',
      recoveryAdvice: 'Light stretching.',
      warmup:   mkInterval('Build Warm-Up', 10, ftp, 0.44, 0.55, 85, 95, false, 'Build gradually.'),
      cooldown: mkInterval('Cool-Down',     10, ftp, 0.44, 0.55, 80, 90, false, 'Wind down.'),
      intervals: [mkInterval('Aerobic Block', mainMins, ftp, 0.61, 0.70, 85, 95, false, 'Steady Z2.')],
    };
  }

  if (type === 'tempo') {
    const warmMins = 15, coolMins = 10;
    const available = dur - warmMins - coolMins;
    const recMins = 5;
    // Use 2 blocks if <55 min main, else 3
    const numBlocks = available < (2 * 8 + recMins) ? 2 : 3;
    const blockMins = Math.max(8, Math.floor((available - (numBlocks - 1) * recMins) / numBlocks));
    const intervals = [];
    for (let i = 0; i < numBlocks; i++) {
      intervals.push(mkInterval(`Tempo Block ${i+1}`, blockMins, ftp, 0.76, 0.90, 85, 95, false, `Tempo effort.`));
      if (i < numBlocks - 1) intervals.push(mkInterval('Recovery', recMins, ftp, 0.44, 0.55, 80, 90, true, 'Recover.'));
    }
    return {
      type, durationMins: dur, tss: rnd(dur * 0.70), estimatedIF: 0.82,
      title: 'Tempo Builder',
      coachNotes: 'Sustained tempo.',
      nutritionNotes: 'Fuel before.',
      recoveryAdvice: 'Rest tomorrow.',
      warmup:   mkInterval('Progressive Warm-Up', warmMins, ftp, 0.44, 0.55, 85, 95, false, 'Build up.'),
      cooldown: mkInterval('Cool-Down', coolMins, ftp, 0.44, 0.55, 80, 90, false, 'Wind down.'),
      intervals,
    };
  }

  if (type === 'threshold') {
    const warmMins = 15, coolMins = 10;
    const available = dur - warmMins - coolMins;
    const recMins = 5;
    const numBlocks = available < 25 ? 1 : 2;
    const blockMins = Math.floor((available - (numBlocks - 1) * recMins) / numBlocks);
    const intervals = [];
    for (let i = 0; i < numBlocks; i++) {
      intervals.push(mkInterval(`Threshold ${i+1}`, blockMins, ftp, 0.91, 1.05, 85, 95, false, `FTP work.`));
      if (i < numBlocks - 1) intervals.push(mkInterval('Recovery', recMins, ftp, 0.44, 0.55, 80, 90, true, 'Recover.'));
    }
    return {
      type, durationMins: dur, tss: rnd(dur * 0.85), estimatedIF: 0.93,
      title: 'FTP Attack',
      coachNotes: 'Threshold work.',
      nutritionNotes: 'Fuel well.',
      recoveryAdvice: 'Rest tomorrow.',
      warmup:   mkInterval('Threshold Warm-Up', warmMins, ftp, 0.44, 0.55, 85, 95, false, 'Build up.'),
      cooldown: mkInterval('Cool-Down', coolMins, ftp, 0.44, 0.55, 80, 90, false, 'Wind down.'),
      intervals,
    };
  }

  if (type === 'vo2max') {
    const warmMins = 20, coolMins = 10;
    const onMins  = 4, offMins  = 4;
    const reps = Math.max(2, Math.floor((dur - warmMins - coolMins) / (onMins + offMins)));
    const intervals = [];
    for (let i = 0; i < reps; i++) {
      intervals.push(mkInterval(`VO2max ${i+1}`, onMins, ftp, 1.06, 1.20, 95, 110, false, `Hard effort.`));
      intervals.push(mkInterval('Full Recovery', offMins, ftp, 0.44, 0.55, 75, 85, true, 'Recover.'));
    }
    return {
      type, durationMins: dur, tss: rnd(dur * 0.95), estimatedIF: 1.00,
      title: `VO2max Surge ×${reps}`,
      coachNotes: 'VO2max work.',
      nutritionNotes: 'Caffeine helps.',
      recoveryAdvice: '2 days recovery.',
      warmup:   mkInterval('Extended Warm-Up', warmMins, ftp, 0.44, 0.55, 85, 95, false, 'Build up.'),
      cooldown: mkInterval('Cool-Down', coolMins, ftp, 0.44, 0.55, 80, 90, false, 'Wind down.'),
      intervals,
    };
  }

  throw new Error(`Unknown type: ${type}`);
}

// ── ZWO generator (mirrors utils/zwoExport.ts) ─────────────────────────────

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function pwr(watts, ftp) {
  return Math.max(0.001, Math.min(2.5, watts / ftp)).toFixed(3);
}

function toSecs(mins) {
  return Math.max(1, Math.round(mins * 60));
}

function flatIntervals(intervals, ftp) {
  const lines = [];
  for (const iv of intervals) {
    if (iv.durationMins <= 0) continue;
    const dur = toSecs(iv.durationMins);
    if (iv.isRecovery) {
      lines.push(`    <FreeRide Duration="${dur}" FlatRoad="0"/>`);
    } else {
      const power = pwr((iv.wattsMin + iv.wattsMax) / 2, ftp);
      lines.push(`    <SteadyState Duration="${dur}" Power="${power}"/>`);
    }
  }
  return lines;
}

function generateZwoXml(workout, ftp) {
  const lines = [];
  lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  lines.push('<workout_file>');
  lines.push(`  <author>DAG Coach</author>`);
  lines.push(`  <name>${escapeXml(workout.title)}</name>`);
  lines.push(`  <description>${escapeXml(workout.coachNotes)}</description>`);
  lines.push(`  <sportType>bike</sportType>`);
  lines.push(`  <tags/>`);
  lines.push(`  <workout>`);

  if (workout.warmup.durationMins > 0) {
    const dur = toSecs(workout.warmup.durationMins);
    const lo  = pwr(workout.warmup.wattsMin,  ftp);
    const hi  = pwr(workout.warmup.wattsMax,  ftp);
    lines.push(`    <Warmup Duration="${dur}" PowerLow="${lo}" PowerHigh="${hi}"/>`);
  }

  if (workout.type === 'vo2max') {
    const hard = workout.intervals.filter(iv => !iv.isRecovery);
    const rec  = workout.intervals.filter(iv =>  iv.isRecovery);
    if (hard.length >= 2 && rec.length >= 2) {
      const onDur    = toSecs(hard[0].durationMins);
      const offDur   = toSecs(rec[0].durationMins);
      const onPower  = pwr((hard[0].wattsMin + hard[0].wattsMax) / 2, ftp);
      const offPower = pwr((rec[0].wattsMin  + rec[0].wattsMax)  / 2, ftp);
      lines.push(
        `    <IntervalsT Repeat="${hard.length}" OnDuration="${onDur}" ` +
        `OffDuration="${offDur}" OnPower="${onPower}" OffPower="${offPower}"/>`,
      );
    } else {
      lines.push(...flatIntervals(workout.intervals, ftp));
    }
  } else {
    lines.push(...flatIntervals(workout.intervals, ftp));
  }

  if (workout.cooldown.durationMins > 0) {
    const dur = toSecs(workout.cooldown.durationMins);
    const lo  = pwr(workout.cooldown.wattsMin, ftp);
    const hi  = pwr(workout.cooldown.wattsMax, ftp);
    lines.push(`    <Cooldown Duration="${dur}" PowerLow="${lo}" PowerHigh="${hi}"/>`);
  }

  lines.push(`  </workout>`);
  lines.push(`</workout_file>`);
  return lines.join('\n');
}

// ── Validator ──────────────────────────────────────────────────────────────

const VALID_SEGMENT_TYPES = new Set(['Warmup','Cooldown','SteadyState','IntervalsT','FreeRide','Ramp','MaxEffort','RestDay']);

function parseAttr(tag, attr) {
  const m = tag.match(new RegExp(`${attr}="([^"]+)"`));
  return m ? m[1] : null;
}

function validateZwo(xml, label) {
  const errors = [];

  // 1. Root element
  if (!/<workout_file>/.test(xml)) errors.push('Missing <workout_file> root element');

  // 2. Required children
  for (const field of ['author','name','description','sportType','tags','workout']) {
    if (!new RegExp(`<${field}[>/ ]`).test(xml)) errors.push(`Missing <${field}> element`);
  }

  // 3. sportType == bike
  const sportType = xml.match(/<sportType>([^<]+)<\/sportType>/)?.[1];
  if (sportType !== 'bike') errors.push(`sportType should be "bike", got "${sportType}"`);

  // 4. Extract segments
  const workoutContent = xml.match(/<workout>([\s\S]*?)<\/workout>/)?.[1] ?? '';
  const segmentMatches = [...workoutContent.matchAll(/<(\w+)\s([^/]*)\/?>/g)];

  if (segmentMatches.length === 0) errors.push('<workout> contains no segments');

  let totalSecs = 0;
  const segmentNames = segmentMatches.map(m => m[1]);

  for (const [, tagName, attrs] of segmentMatches) {
    const fullTag = `<${tagName} ${attrs}>`;

    // 5. Valid type
    if (!VALID_SEGMENT_TYPES.has(tagName)) {
      errors.push(`Unknown segment type: ${tagName}`);
      continue;
    }

    if (tagName === 'Warmup' || tagName === 'Cooldown') {
      const dur = parseFloat(parseAttr(fullTag, 'Duration') ?? '0');
      const lo  = parseFloat(parseAttr(fullTag, 'PowerLow')  ?? '0');
      const hi  = parseFloat(parseAttr(fullTag, 'PowerHigh') ?? '0');
      if (dur <= 0) errors.push(`${tagName}: Duration must be > 0 (got ${dur})`);
      if (lo < 0.001) errors.push(`${tagName}: PowerLow must be ≥ 0.001 (got ${lo})`);
      if (hi < 0.001) errors.push(`${tagName}: PowerHigh must be ≥ 0.001 (got ${hi})`);
      totalSecs += dur;
    }

    if (tagName === 'SteadyState') {
      const dur   = parseFloat(parseAttr(fullTag, 'Duration') ?? '0');
      const power = parseFloat(parseAttr(fullTag, 'Power')    ?? '0');
      if (dur <= 0) errors.push(`SteadyState: Duration must be > 0 (got ${dur})`);
      if (power < 0.001 || power > 2.5) errors.push(`SteadyState: Power out of range [0.001, 2.5] (got ${power})`);
      totalSecs += dur;
    }

    if (tagName === 'IntervalsT') {
      const repeat   = parseInt(parseAttr(fullTag, 'Repeat')    ?? '0');
      const onDur    = parseFloat(parseAttr(fullTag, 'OnDuration')  ?? '0');
      const offDur   = parseFloat(parseAttr(fullTag, 'OffDuration') ?? '0');
      const onPower  = parseFloat(parseAttr(fullTag, 'OnPower')  ?? '0');
      const offPower = parseFloat(parseAttr(fullTag, 'OffPower') ?? '0');
      if (repeat < 1)  errors.push(`IntervalsT: Repeat must be ≥ 1 (got ${repeat})`);
      if (onDur <= 0)  errors.push(`IntervalsT: OnDuration must be > 0 (got ${onDur})`);
      if (offDur <= 0) errors.push(`IntervalsT: OffDuration must be > 0 (got ${offDur})`);
      if (onPower < 0.001 || onPower > 2.5)   errors.push(`IntervalsT: OnPower out of range (got ${onPower})`);
      if (offPower < 0.001 || offPower > 2.5) errors.push(`IntervalsT: OffPower out of range (got ${offPower})`);
      totalSecs += repeat * (onDur + offDur);
    }

    if (tagName === 'FreeRide') {
      const dur = parseFloat(parseAttr(fullTag, 'Duration') ?? '0');
      if (dur <= 0) errors.push(`FreeRide: Duration must be > 0 (got ${dur})`);
      totalSecs += dur;
    }
  }

  // 10. Total duration
  if (totalSecs <= 0) errors.push(`Total workout duration is 0 seconds`);

  // 11. First = Warmup, last = Cooldown
  if (segmentNames.length > 0) {
    if (segmentNames[0] !== 'Warmup')
      errors.push(`First segment should be Warmup, got ${segmentNames[0]}`);
    if (segmentNames[segmentNames.length - 1] !== 'Cooldown')
      errors.push(`Last segment should be Cooldown, got ${segmentNames[segmentNames.length - 1]}`);
  }

  const totalMins = (totalSecs / 60).toFixed(0);
  const pass = errors.length === 0;
  const icon = pass ? '✓' : '✗';

  if (pass) {
    console.log(`  ${icon}   ${label.padEnd(42)} ${totalMins} min, ${segmentNames.length} segments`);
  } else {
    console.log(`  ${icon}   ${label}`);
    for (const e of errors) console.log(`        ✗ ${e}`);
  }

  return errors;
}

// ── Run ────────────────────────────────────────────────────────────────────

const FTP_SAMPLES = [150, 220, 350];
const GOALS = Object.keys(GOAL_CONFIG);
const DURATIONS = { recovery: 30, endurance: 60, tempo: 55, threshold: 60, vo2max: 60 };

console.log('\n╔══════════════════════════════════════════════════════════════╗');
console.log('║              ZWO Spec Validator — DAG Coach                 ║');
console.log('╚══════════════════════════════════════════════════════════════╝\n');

let total = 0, passed = 0, failed = 0;
const allErrors = [];

// Validate one workout per type per goal per FTP
for (const type of ['recovery','endurance','tempo','threshold','vo2max']) {
  console.log(`── ${type.toUpperCase()} ─────────────────────────────────────────────────`);
  for (const goal of GOALS) {
    for (const ftp of FTP_SAMPLES) {
      const dur = DURATIONS[type];
      const workout = buildWorkout(type, ftp, goal, dur);
      const xml = generateZwoXml(workout, ftp);
      const label = `${goal} goal, FTP=${ftp}w, ${dur}min`;
      const errors = validateZwo(xml, label);
      total++;
      if (errors.length === 0) passed++;
      else { failed++; allErrors.push({ type, goal, ftp, errors }); }
    }
  }
  console.log();
}

// Summary
console.log('────────────────────────────────────────────────────────────────\n');
if (failed === 0) {
  console.log(`${passed}/${total} ZWO files valid — all green ✓\n`);
} else {
  console.log(`${failed} FAILURES out of ${total} files ✗\n`);
  process.exit(1);
}
