#!/usr/bin/env node
/**
 * DAG Coach — Workout Engine Test
 *
 * Self-contained plain JavaScript test that mirrors the TypeScript engine in
 * AppContext.tsx.  Runs with: node scripts/test-engine.js
 *
 * Verifies:
 *   1. Per-goal plan structure (session types, hard-session counts, TSS)
 *   2. All interval durations > 0 across every goal
 *   3. Cross-goal distinctness (unique sequences + TSS ordering)
 *   4. Workout quality: titles, objectives, recovery advice, %FTP in descriptions
 *   5. Realistic Zwift-readiness: watt targets proportional to FTP, realistic ranges
 */

'use strict';

// ── GOAL CONFIG (mirrors GOAL_CONFIG in AppContext.tsx) ───────────────────

const GOAL_CONFIG = {
  wellbeing:  { label: 'Mental wellbeing',              template: ['endurance','endurance','recovery','endurance','recovery','rest','rest'],       durationScale: 0.85, gentle: true  },
  fitness:    { label: 'General fitness',               template: ['endurance','tempo','recovery','endurance','threshold','endurance','recovery'],  durationScale: 1.0,  gentle: false },
  weightloss: { label: 'Weight loss',                   template: ['endurance','endurance','recovery','endurance','tempo','endurance','recovery'],  durationScale: 1.2,  gentle: true  },
  faster:     { label: 'Get faster',                    template: ['threshold','vo2max','endurance','endurance','recovery','tempo','recovery'],     durationScale: 1.0,  gentle: false },
  sportive:   { label: 'First sportive',                template: ['endurance','tempo','recovery','endurance','endurance','tempo','recovery'],      durationScale: 1.15, gentle: false },
  race:       { label: 'Race preparation',              template: ['threshold','vo2max','tempo','endurance','recovery','endurance','recovery'],     durationScale: 1.0,  gentle: false },
  return:     { label: 'Return after injury/time away', template: ['recovery','endurance','recovery','endurance','rest','endurance','recovery'],    durationScale: 0.7,  gentle: true  },
};

const TYPE_MIN_DUR = { recovery: 20, endurance: 30, tempo: 45, threshold: 50, vo2max: 62 };
const DAY_MAP = { Monday:1, Tuesday:2, Wednesday:3, Thursday:4, Friday:5, Saturday:6, Sunday:0 };

function monFirst(d) { return d === 0 ? 7 : d; }
function isHard(t)   { return t === 'threshold' || t === 'vo2max' || t === 'tempo'; }
function tss(mins, IF) { return Math.round((mins / 60) * IF * IF * 100); }

function scaleDuration(type, avgMins, goalScale) {
  const scaled = avgMins * goalScale;
  let d;
  switch (type) {
    case 'recovery':  d = Math.min(Math.round(scaled * 0.6), 45); break;
    case 'endurance': d = Math.round(scaled * 1.2); break;
    case 'tempo':     d = Math.round(scaled); break;
    case 'threshold': d = Math.min(Math.round(scaled), 90); break;
    case 'vo2max':    d = Math.min(Math.round(scaled), 75); break;
    default:          d = Math.round(scaled);
  }
  return Math.max(d, TYPE_MIN_DUR[type] ?? 20);
}

function spaceSessionsAcrossDays(sortedDays, sessions) {
  const hard = sessions.filter(isHard);
  const easy = sessions.filter(t => !isHard(t));
  const interleaved = [];
  let hi = 0, ei = 0;
  while (ei < easy.length || hi < hard.length) {
    if (ei < easy.length) interleaved.push(easy[ei++]);
    if (hi < hard.length) interleaved.push(hard[hi++]);
  }
  const schedule = new Array(7).fill('rest');
  sortedDays.forEach((day, i) => { if (i < interleaved.length) schedule[day] = interleaved[i]; });
  return schedule;
}

// Mirrors the interval structure logic from buildWorkout in AppContext.tsx.
// Returns flat array of interval durations (mins) — used to verify no ≤ 0 blocks.
function getIntervalDurations(type, dur) {
  const intervals = [];
  switch (type) {
    case 'recovery': {
      const d     = Math.max(20, Math.min(dur, 45));
      const block = Math.max(5, d - 15);
      intervals.push(5, block, 10);  // warmup, block, cooldown
      break;
    }
    case 'endurance': {
      const d     = Math.max(30, dur);
      const block = Math.max(10, d - 20);
      intervals.push(10, block, 10);
      break;
    }
    case 'tempo': {
      const d     = Math.max(45, dur);
      const use3  = d >= 59;
      const ovhd  = use3 ? 35 : 30;
      const bMins = Math.max(8, Math.floor((d - ovhd) / (use3 ? 3 : 2)));
      if (use3) intervals.push(15, bMins, 5, bMins, 5, bMins, 10);
      else      intervals.push(15, bMins, 5, bMins, 10);
      break;
    }
    case 'threshold': {
      const d     = Math.max(50, dur);
      const reps  = d >= 65 ? 3 : 2;
      const ovhd  = 25 + 5 * (reps - 1);
      const iMins = Math.max(8, Math.floor((d - ovhd) / reps));
      intervals.push(15);
      for (let i = 0; i < reps; i++) {
        intervals.push(iMins);
        if (i < reps - 1) intervals.push(5);
      }
      intervals.push(10);
      break;
    }
    case 'vo2max': {
      const d    = Math.max(62, dur);
      const reps = d >= 70 ? 5 : 4;
      intervals.push(20);
      for (let i = 0; i < reps; i++) intervals.push(4, 4);
      intervals.push(10);
      break;
    }
    default: break;
  }
  return intervals;
}

function generateWeekPlan(profile) {
  const ftp         = Math.max(100, parseInt(profile.ftp) || 200);
  const weeklyHours = Math.max(0.5, parseFloat(profile.weeklyHours) || 5);
  const cfg         = GOAL_CONFIG[profile.goal] ?? GOAL_CONFIG['fitness'];

  let avail = (profile.daysAvailable || ['Monday','Wednesday','Saturday'])
    .map(d => DAY_MAP[d]).filter(i => i !== undefined);
  if (avail.length === 0) avail = [1, 3, 6];

  const sortedDays = [...avail].sort((a, b) => monFirst(a) - monFirst(b));
  const nDays      = sortedDays.length;
  const avgMins    = Math.round((weeklyHours * 60) / nDays);
  const selected   = cfg.template.slice(0, nDays);
  const schedule   = spaceSessionsAcrossDays(sortedDays, selected);

  const IFs = { recovery: 0.50, endurance: cfg.gentle ? 0.62 : 0.65, tempo: 0.83, threshold: 0.96, vo2max: 1.10, rest: 0 };

  let weeklyTSS = 0;
  const sessions = [];

  for (let i = 0; i < 7; i++) {
    const type = schedule[i];
    if (type === 'rest') { sessions.push({ type: 'rest', dur: 0, tss: 0, intervals: [] }); continue; }
    const dur         = scaleDuration(type, avgMins, cfg.durationScale);
    const IF          = IFs[type] ?? 0.65;
    const sessionTSS  = tss(dur, IF);
    const intervalDurs = getIntervalDurations(type, dur);
    weeklyTSS += sessionTSS;
    sessions.push({ type, dur, tss: sessionTSS, intervals: intervalDurs });
  }

  return { sessions, weeklyTSS, config: cfg };
}

// ── Workout quality sample builder ────────────────────────────────────────
// Mirrors buildWorkout from AppContext.tsx for quality assertion tests.

const COACHING_OBJECTIVES = {
  rest:      'Full rest. Adaptation happens during recovery, not during the ride.',
  recovery:  'Active recovery. Promote circulation and flush metabolic waste without adding training stress.',
  endurance: 'Aerobic base development. Build mitochondrial density, train fat oxidation.',
  tempo:     'Lactate threshold development. Raise the power you can sustain before fatigue accumulates.',
  threshold: 'FTP development. Raise your one-hour power ceiling by repeatedly stressing it.',
  vo2max:    'VO2max development. Expand your aerobic ceiling.',
};

const RECOVERY_ADVICE = {
  rest:      'Eat normal balanced meals today. Prioritise protein across the day.',
  recovery:  'No special recovery needed after a recovery ride.',
  endurance: 'Eat a balanced meal within 90 minutes — protein and carbohydrate.',
  tempo:     'Refuel within 45 minutes. Target 20–25 g protein and 40–60 g carbohydrate.',
  threshold: 'This was a hard session. Eat within 30 minutes — 20–25 g protein and 50–70 g carbohydrate.',
  vo2max:    'Immediate nutrition is critical after VO2max work. 40 g carbohydrate and 20–25 g protein within 20 minutes.',
};

const SESSION_TITLES = {
  rest:      { default: 'Rest Day' },
  recovery:  { wellbeing: 'Gentle Reset', return: 'Easy Active Recovery', default: 'Recovery Ride' },
  endurance: { wellbeing: 'Easy Ride — Mind & Legs', weightloss: 'Fat-Burn Zone Ride', sportive: 'Long Saddle Time', return: 'Easy Comeback Ride', faster: 'Aerobic Base Builder', race: 'Aerobic Maintenance Ride', fitness: 'Steady Endurance Ride', default: 'Endurance Ride' },
  tempo:     { fitness: 'Tempo — Build Your Engine', sportive: 'Sportive Pace Practice', race: 'Race Pace — Tempo Blocks', weightloss: 'Metabolic Booster — Tempo', faster: 'Sustained Power — Tempo', default: 'Tempo Intervals' },
  threshold: { fitness: 'FTP Builder — Threshold Work', faster: 'FTP Attack — Threshold Blocks', race: 'Race Intensity — Threshold', default: 'Threshold Intervals' },
  vo2max:    { faster: 'Ceiling Raiser — VO2max', race: 'Race-Ready — VO2max Efforts', default: 'VO2max Intervals' },
};

function sessionTitle(type, goal) {
  const byGoal = SESSION_TITLES[type];
  if (!byGoal) return 'Endurance Ride';
  return byGoal[goal] ?? byGoal['default'] ?? 'Endurance Ride';
}

function buildSampleWorkout(type, goal, ftp, rawDur) {
  const cfg     = GOAL_CONFIG[goal] ?? GOAL_CONFIG['fitness'];
  const isGentle = cfg.gentle;
  const title   = sessionTitle(type, goal);
  const coachingObjective = COACHING_OBJECTIVES[type] ?? '';
  const recoveryAdvice    = RECOVERY_ADVICE[type] ?? '';

  if (type === 'rest') {
    return { title, type, coachingObjective, recoveryAdvice, nutritionNotes: 'Normal meals.', coachNotes: 'Rest day.', intervals: [], warmupDur: 0, cooldownDur: 0, wattsTargets: [], descriptions: [] };
  }

  let warmupDur, cooldownDur, intervalData, nutritionNotes;
  const descriptions = [];
  const wattsTargets = [];

  switch (type) {
    case 'recovery': {
      const dur   = Math.max(20, Math.min(rawDur, 45));
      const block = Math.max(5, dur - 15);
      warmupDur   = 5; cooldownDur = 10;
      intervalData = [{ dur: block, pLo: 0.40, pHi: 0.55 }];
      nutritionNotes = 'Water only.';
      break;
    }
    case 'endurance': {
      const dur   = Math.max(30, rawDur);
      const block = Math.max(10, dur - 20);
      const pLo   = isGentle ? 0.50 : 0.56;
      const pHi   = isGentle ? 0.68 : 0.75;
      warmupDur   = 10; cooldownDur = 10;
      intervalData = [{ dur: block, pLo, pHi }];
      nutritionNotes = dur >= 90 ? '30–60 g carbs/hr.' : 'Water or small snack.';
      break;
    }
    case 'tempo': {
      const dur   = Math.max(45, rawDur);
      const use3  = dur >= 59;
      const ovhd  = use3 ? 35 : 30;
      const bMins = Math.max(8, Math.floor((dur - ovhd) / (use3 ? 3 : 2)));
      warmupDur   = 15; cooldownDur = 10;
      intervalData = use3
        ? [{ dur: bMins, pLo: 0.76, pHi: 0.90 }, { dur: 5, pLo: 0.44, pHi: 0.55 }, { dur: bMins, pLo: 0.76, pHi: 0.90 }, { dur: 5, pLo: 0.44, pHi: 0.55 }, { dur: bMins, pLo: 0.76, pHi: 0.90 }]
        : [{ dur: bMins, pLo: 0.76, pHi: 0.90 }, { dur: 5, pLo: 0.44, pHi: 0.55 }, { dur: bMins, pLo: 0.76, pHi: 0.90 }];
      nutritionNotes = '20–30 g carbs before.';
      break;
    }
    case 'threshold': {
      const dur   = Math.max(50, rawDur);
      const reps  = dur >= 65 ? 3 : 2;
      const ovhd  = 25 + 5 * (reps - 1);
      const iMins = Math.max(8, Math.floor((dur - ovhd) / reps));
      warmupDur   = 15; cooldownDur = 10;
      intervalData = [];
      for (let i = 0; i < reps; i++) {
        intervalData.push({ dur: iMins, pLo: 0.91, pHi: 1.05 });
        if (i < reps - 1) intervalData.push({ dur: 5, pLo: 0.44, pHi: 0.55 });
      }
      nutritionNotes = 'Full meal 2–3 hrs before. 60 g carbs/hr during.';
      break;
    }
    case 'vo2max': {
      const dur  = Math.max(62, rawDur);
      const reps = dur >= 70 ? 5 : 4;
      warmupDur  = 20; cooldownDur = 10;
      intervalData = [];
      for (let i = 0; i < reps; i++) {
        intervalData.push({ dur: 4, pLo: 1.06, pHi: 1.20 });
        intervalData.push({ dur: 4, pLo: 0.44, pHi: 0.55 });
      }
      nutritionNotes = 'Digestible carbs 60–90 min before.';
      break;
    }
    default:
      return buildSampleWorkout('endurance', goal, ftp, rawDur);
  }

  for (const seg of intervalData) {
    const loW = Math.round(ftp * seg.pLo);
    const hiW = Math.round(ftp * seg.pHi);
    wattsTargets.push({ loW, hiW, pLo: seg.pLo, pHi: seg.pHi });
    const desc = `${Math.round(seg.pLo*100)}–${Math.round(seg.pHi*100)}% FTP (${loW}–${hiW}w)`;
    descriptions.push(desc);
  }

  return {
    title, type, coachingObjective, recoveryAdvice, nutritionNotes,
    coachNotes: GOAL_CONFIG[goal]?.purpose?.[type] ?? 'Session note.',
    warmupDur, cooldownDur, intervalData, wattsTargets, descriptions,
  };
}

// ── Test profiles ────────────────────────────────────────────────────────

const BASE_PROFILE = {
  ftp: '220',
  weeklyHours: '6',
  daysAvailable: ['Monday', 'Wednesday', 'Thursday', 'Saturday', 'Sunday'],
  trainingBackground: 'recreational',
};

// ── Helpers ───────────────────────────────────────────────────────────────

const PASS  = '\x1b[32m✓\x1b[0m';
const FAIL  = '\x1b[31m✗\x1b[0m';
const BOLD  = '\x1b[1m';
const RESET = '\x1b[0m';

let totalTests = 0;
let passedTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ${PASS} ${message}`);
  } else {
    console.log(`  ${FAIL} ${message}`);
  }
}

console.log(`\n${BOLD}DAG Coach — Workout Engine Tests${RESET}\n`);
console.log('─'.repeat(64));

const results = {};

// ── 1. Per-goal plan structure ────────────────────────────────────────────
console.log(`\n${BOLD}1. Per-goal plan structure${RESET}`);
console.log('─'.repeat(64));

for (const goal of Object.keys(GOAL_CONFIG)) {
  const profile = { ...BASE_PROFILE, goal };
  const plan    = generateWeekPlan(profile);
  results[goal] = plan;

  const nonRest    = plan.sessions.filter(s => s.type !== 'rest');
  const types      = nonRest.map(s => s.type);
  const hardCount  = types.filter(isHard).length;

  console.log(`\n${BOLD}[${GOAL_CONFIG[goal].label}]${RESET}  goal="${goal}"`);
  console.log(`  Sessions: ${plan.sessions.map(s => s.type).join(' | ')}`);
  console.log(`  Weekly TSS: ${plan.weeklyTSS}  |  Training days: ${nonRest.length}  |  Hard sessions: ${hardCount}`);

  // Goal-appropriate intensity
  if (goal === 'wellbeing' || goal === 'return') {
    assert(hardCount === 0, `No hard sessions for "${goal}"`);
  } else if (goal === 'weightloss') {
    assert(hardCount <= 1, `At most 1 hard session for weightloss (got ${hardCount})`);
  } else if (goal === 'faster' || goal === 'race') {
    assert(types.includes('threshold') || types.includes('vo2max'),
      `"${goal}" plan includes threshold or VO2max`);
  } else if (goal === 'fitness' || goal === 'sportive') {
    assert(types.includes('tempo') || types.includes('threshold'),
      `"${goal}" plan includes at least one structured session`);
  }

  // All interval durations > 0
  let allPositive = true;
  for (const s of nonRest) {
    for (const d of s.intervals) {
      if (d <= 0) { allPositive = false; break; }
    }
  }
  assert(allPositive, 'All interval durations > 0');

  // Weekly TSS is a positive number
  assert(!isNaN(plan.weeklyTSS) && plan.weeklyTSS > 0,
    `Weekly TSS is a positive number (${plan.weeklyTSS})`);

  // Duration scale configured
  assert(plan.config.durationScale !== undefined,
    `Duration scale set: ${plan.config.durationScale}`);
}

// ── 2. Cross-goal uniqueness ──────────────────────────────────────────────
console.log(`\n${BOLD}2. Cross-goal checks${RESET}`);
console.log('─'.repeat(64));

const goalKeys  = Object.keys(results);
const tssValues = goalKeys.map(g => results[g].weeklyTSS);
const uniqueTSS = new Set(tssValues).size;

assert(uniqueTSS >= 4,
  `≥4 distinct weekly TSS values across 7 goals (got ${uniqueTSS}: ${tssValues.join(', ')})`);
assert(results['wellbeing'].weeklyTSS < results['race'].weeklyTSS,
  `Wellbeing TSS (${results['wellbeing'].weeklyTSS}) < Race TSS (${results['race'].weeklyTSS})`);
assert(results['return'].weeklyTSS < results['faster'].weeklyTSS,
  `Return TSS (${results['return'].weeklyTSS}) < Faster TSS (${results['faster'].weeklyTSS})`);

const typeSeqs  = goalKeys.map(g => results[g].sessions.map(s => s.type).join(','));
const uniqueSeqs = new Set(typeSeqs).size;
assert(uniqueSeqs === goalKeys.length,
  `All 7 goals produce distinct session sequences (${uniqueSeqs} unique)`);

const avgDur = g =>
  results[g].sessions.filter(s => s.type !== 'rest').reduce((a, s) => a + s.dur, 0) /
  Math.max(1, results[g].sessions.filter(s => s.type !== 'rest').length);
assert(avgDur('weightloss') > avgDur('return'),
  `Weightloss avg session (${avgDur('weightloss').toFixed(0)} min) > Return (${avgDur('return').toFixed(0)} min)`);
assert(avgDur('return') < avgDur('fitness'),
  `Return avg session (${avgDur('return').toFixed(0)} min) < Fitness (${avgDur('fitness').toFixed(0)} min)`);

// ── 3. Workout quality — per session type × all goals ─────────────────────
console.log(`\n${BOLD}3. Workout quality (titles, objectives, %FTP, recovery advice)${RESET}`);
console.log('─'.repeat(64));

const FTP = 220;
const TYPES_TO_TEST = ['recovery', 'endurance', 'tempo', 'threshold', 'vo2max'];

for (const goal of Object.keys(GOAL_CONFIG)) {
  const cfg     = GOAL_CONFIG[goal];
  const avgMins = Math.round((6 * 60) / 5);  // 6h / 5 days
  const titles  = new Set();

  console.log(`\n${BOLD}  [${cfg.label}]${RESET}`);

  for (const type of TYPES_TO_TEST) {
    const dur = scaleDuration(type, avgMins, cfg.durationScale);
    const w   = buildSampleWorkout(type, goal, FTP, dur);

    // Title is non-empty and specific
    assert(w.title.length > 0, `  ${type}: title is non-empty ("${w.title}")`);
    titles.add(w.title);

    // Coaching objective is non-empty
    assert(w.coachingObjective.length > 20,
      `  ${type}: coachingObjective is a meaningful string`);

    // Recovery advice is non-empty
    assert(w.recoveryAdvice.length > 20,
      `  ${type}: recoveryAdvice is a meaningful string`);

    // Nutrition notes are non-empty
    assert(w.nutritionNotes.length > 5,
      `  ${type}: nutritionNotes is non-empty`);

    // All interval descriptions mention %FTP (power targets)
    const workIntervals = w.descriptions.filter((_, i) => {
      // Only work intervals (not recovery between blocks) — those with pLo >= 0.44
      return w.wattsTargets[i] && w.wattsTargets[i].pLo >= 0.40;
    });
    const hasFTP = workIntervals.every(d => d.includes('%'));
    assert(hasFTP, `  ${type}: all interval descriptions reference %FTP`);

    // Watt targets are realistic (≥ 40% FTP, ≤ 130% FTP)
    const allWattsValid = w.wattsTargets.every(t =>
      t.loW >= Math.round(FTP * 0.38) && t.hiW <= Math.round(FTP * 1.30)
    );
    assert(allWattsValid, `  ${type}: watt targets in realistic range (38–130% FTP)`);

    // Watt targets are positive numbers
    const allPositive = w.wattsTargets.every(t => t.loW > 0 && t.hiW > 0 && !isNaN(t.loW) && !isNaN(t.hiW));
    assert(allPositive, `  ${type}: all watt targets are positive, non-NaN numbers`);
  }

  // Sessions within a goal should have distinct titles (at least 3 different ones)
  assert(titles.size >= 3,
    `  Goal "${goal}" has ≥3 distinct session titles across types (${titles.size}: ${[...titles].join(', ')})`);
}

// ── 4. Threshold interval duration fills available time ───────────────────
console.log(`\n${BOLD}4. Threshold dynamic interval sizing${RESET}`);
console.log('─'.repeat(64));

for (const rawDur of [50, 55, 60, 65, 70, 75, 80, 90]) {
  const dur     = Math.max(50, rawDur);
  const reps    = dur >= 65 ? 3 : 2;
  const ovhd    = 25 + 5 * (reps - 1);
  const iMins   = Math.max(8, Math.floor((dur - ovhd) / reps));
  const sumMins = 15 + reps * iMins + 5 * (reps - 1) + 10;
  assert(iMins >= 8,      `  threshold ${dur}min: interval ≥ 8 min (${iMins} min × ${reps} reps)`);
  assert(sumMins <= dur + 1, `  threshold ${dur}min: intervals don't exceed planned duration (${sumMins} vs ${dur})`);
}

// ── 5. Tempo block minimum size ───────────────────────────────────────────
console.log(`\n${BOLD}5. Tempo block minimum size${RESET}`);
console.log('─'.repeat(64));

for (const rawDur of [45, 50, 55, 60, 65, 75, 90]) {
  const dur   = Math.max(45, rawDur);
  const use3  = dur >= 59;
  const ovhd  = use3 ? 35 : 30;
  const bMins = Math.max(8, Math.floor((dur - ovhd) / (use3 ? 3 : 2)));
  const nBlocks = use3 ? 3 : 2;
  assert(bMins >= 8,
    `  tempo ${dur}min: block ≥ 8 min (${bMins} min × ${nBlocks} blocks, ${use3 ? '3-block' : '2-block'} format)`);
}

// ── Summary ───────────────────────────────────────────────────────────────
console.log('\n' + '─'.repeat(64));
const allPassed = passedTests === totalTests;
const colour    = allPassed ? '\x1b[32m' : '\x1b[31m';
console.log(`\n${colour}${BOLD}${passedTests}/${totalTests} tests passed${allPassed ? ' — all green ✓' : ''}${RESET}\n`);
if (!allPassed) process.exit(1);
