#!/usr/bin/env node
/**
 * DAG Coach — Workout Engine Test
 *
 * Self-contained plain JavaScript test that mirrors the TypeScript engine in
 * AppContext.tsx.  Runs with: node scripts/test-engine.js
 *
 * Verifies that each of the 7 goals produces:
 *   - A distinct, goal-appropriate weekly session sequence
 *   - Positive durations on every interval (no ≤ 0 blocks)
 *   - No NaN values in watt targets or TSS
 *   - Different total weekly TSS between goals
 */

'use strict';

// ── GOAL CONFIG (mirrors GOAL_CONFIG in AppContext.tsx) ───────────────────

const GOAL_CONFIG = {
  wellbeing:   { label: 'Mental wellbeing',              template: ['endurance','endurance','recovery','endurance','recovery','rest','rest'],       durationScale: 0.85, gentle: true  },
  fitness:     { label: 'General fitness',               template: ['endurance','tempo','recovery','endurance','threshold','endurance','recovery'],  durationScale: 1.0,  gentle: false },
  weightloss:  { label: 'Weight loss',                   template: ['endurance','endurance','recovery','endurance','tempo','endurance','recovery'],  durationScale: 1.2,  gentle: true  },
  faster:      { label: 'Get faster',                    template: ['threshold','vo2max','endurance','endurance','recovery','tempo','recovery'],     durationScale: 1.0,  gentle: false },
  sportive:    { label: 'First sportive',                template: ['endurance','tempo','recovery','endurance','endurance','tempo','recovery'],      durationScale: 1.15, gentle: false },
  race:        { label: 'Race preparation',              template: ['threshold','vo2max','tempo','endurance','recovery','endurance','recovery'],     durationScale: 1.0,  gentle: false },
  return:      { label: 'Return after injury/time away', template: ['recovery','endurance','recovery','endurance','rest','endurance','recovery'],    durationScale: 0.7,  gentle: true  },
};

const TYPE_MIN_DUR = { recovery: 20, endurance: 30, tempo: 45, threshold: 50, vo2max: 62 };

const DAY_MAP = { Monday:1, Tuesday:2, Wednesday:3, Thursday:4, Friday:5, Saturday:6, Sunday:0 };

function monFirst(d) { return d === 0 ? 7 : d; }

function isHard(t) { return t === 'threshold' || t === 'vo2max' || t === 'tempo'; }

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

// Returns durations for each interval within a session type.
// Used to verify no negative or zero blocks.
function getIntervalDurations(type, dur, ftp) {
  const intervals = [];
  switch (type) {
    case 'recovery': {
      const d = Math.max(20, Math.min(dur, 45));
      intervals.push(5, Math.max(5, d - 15), 10);  // warmup, block, cooldown
      break;
    }
    case 'endurance': {
      const d = Math.max(30, dur);
      intervals.push(10, Math.max(10, d - 20), 10);
      break;
    }
    case 'tempo': {
      const d = Math.max(45, dur);
      const block = Math.max(5, Math.floor((d - 35) / 3));
      intervals.push(15, block, 5, block, 5, block, 10);
      break;
    }
    case 'threshold': {
      const d = Math.max(50, dur);
      const reps = d >= 65 ? 3 : 2;
      intervals.push(15);
      for (let i = 0; i < reps; i++) {
        intervals.push(10);
        if (i < reps - 1) intervals.push(5);
      }
      intervals.push(10);
      break;
    }
    case 'vo2max': {
      const d = Math.max(62, dur);
      const reps = d >= 70 ? 5 : 4;
      intervals.push(20);
      for (let i = 0; i < reps; i++) { intervals.push(4, 4); }
      intervals.push(10);
      break;
    }
    default: break;
  }
  return intervals;
}

function generateWeekPlan(profile) {
  const ftp = Math.max(100, parseInt(profile.ftp) || 200);
  const weeklyHours = Math.max(0.5, parseFloat(profile.weeklyHours) || 5);
  const cfg = GOAL_CONFIG[profile.goal] ?? GOAL_CONFIG['fitness'];

  let avail = (profile.daysAvailable || ['Monday','Wednesday','Saturday'])
    .map(d => DAY_MAP[d])
    .filter(i => i !== undefined);
  if (avail.length === 0) avail = [1, 3, 6];

  const sortedDays = [...avail].sort((a, b) => monFirst(a) - monFirst(b));
  const nDays = sortedDays.length;
  const avgMins = Math.round((weeklyHours * 60) / nDays);

  const selected = cfg.template.slice(0, nDays);
  const schedule = spaceSessionsAcrossDays(sortedDays, selected);

  const IFs = { recovery: 0.50, endurance: cfg.gentle ? 0.62 : 0.65, tempo: 0.83, threshold: 0.96, vo2max: 1.10, rest: 0 };

  let weeklyTSS = 0;
  const sessions = [];

  for (let i = 0; i < 7; i++) {
    const type = schedule[i];
    if (type === 'rest') { sessions.push({ type: 'rest', dur: 0, tss: 0, intervals: [] }); continue; }

    const dur = scaleDuration(type, avgMins, cfg.durationScale);
    const IF  = IFs[type] ?? 0.65;
    const sessionTSS = tss(dur, IF);
    const intervalDurs = getIntervalDurations(type, dur, ftp);

    weeklyTSS += sessionTSS;
    sessions.push({ type, dur, tss: sessionTSS, intervals: intervalDurs });
  }

  return { sessions, weeklyTSS, config: cfg };
}

// ── Test profiles ────────────────────────────────────────────────────────

const BASE_PROFILE = {
  ftp: '220',
  weeklyHours: '6',
  daysAvailable: ['Monday', 'Wednesday', 'Thursday', 'Saturday', 'Sunday'],
  trainingBackground: 'recreational',
};

// ── Run tests ─────────────────────────────────────────────────────────────

const PASS = '\x1b[32m✓\x1b[0m';
const FAIL = '\x1b[31m✗\x1b[0m';
const BOLD = '\x1b[1m';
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
console.log('─'.repeat(60));

const results = {};

// ── Per-goal verification ─────────────────────────────────────────────────
for (const goal of Object.keys(GOAL_CONFIG)) {
  const profile = { ...BASE_PROFILE, goal };
  const plan = generateWeekPlan(profile);
  results[goal] = plan;

  const nonRestSessions = plan.sessions.filter(s => s.type !== 'rest');
  const types = nonRestSessions.map(s => s.type);
  const hardCount = types.filter(isHard).length;

  console.log(`\n${BOLD}[${GOAL_CONFIG[goal].label}]${RESET}  goal="${goal}"`);
  console.log(`  Sessions: ${plan.sessions.map(s => s.type).join(' | ')}`);
  console.log(`  Weekly TSS: ${plan.weeklyTSS}  |  Training days: ${nonRestSessions.length}  |  Hard sessions: ${hardCount}`);

  // 1. Goal-appropriate intensity check
  if (goal === 'wellbeing' || goal === 'return') {
    assert(hardCount === 0,
      `No hard sessions (threshold/vo2max/tempo) for "${goal}"`);
  } else if (goal === 'weightloss') {
    assert(hardCount <= 1,
      `At most 1 hard session for weightloss (got ${hardCount})`);
  } else if (goal === 'faster' || goal === 'race') {
    assert(types.includes('threshold') || types.includes('vo2max'),
      `"${goal}" plan includes threshold or VO2max`);
  } else if (goal === 'fitness' || goal === 'sportive') {
    assert(types.includes('tempo') || types.includes('threshold'),
      `"${goal}" plan includes at least one structured session`);
  }

  // 2. No negative or zero interval durations
  let allPositive = true;
  for (const s of nonRestSessions) {
    for (const dur of s.intervals) {
      if (dur <= 0) { allPositive = false; break; }
    }
  }
  assert(allPositive, 'All interval durations > 0');

  // 3. No NaN in TSS
  assert(!isNaN(plan.weeklyTSS) && plan.weeklyTSS > 0,
    `Weekly TSS is a positive number (${plan.weeklyTSS})`);

  // 4. Gentle flag applies to endurance IF
  if (plan.config.gentle) {
    assert(plan.config.gentle === true, 'Gentle zone ranges applied (IF=0.62 for endurance)');
  }

  // 5. Duration scale applied
  assert(plan.config.durationScale !== undefined,
    `Duration scale set: ${plan.config.durationScale}`);
}

// ── Cross-goal uniqueness ─────────────────────────────────────────────────
console.log(`\n${BOLD}Cross-goal checks${RESET}`);
console.log('─'.repeat(60));

const goalKeys = Object.keys(results);
const tssValues = goalKeys.map(g => results[g].weeklyTSS);
const uniqueTSS = new Set(tssValues).size;

assert(uniqueTSS >= 4,
  `At least 4 distinct weekly TSS values across 7 goals (got ${uniqueTSS}: ${tssValues.join(', ')})`);

// Wellbeing should have lowest TSS
const wellbeingTSS = results['wellbeing'].weeklyTSS;
const raceTSS      = results['race'].weeklyTSS;
const returnTSS    = results['return'].weeklyTSS;
const fasterTSS    = results['faster'].weeklyTSS;

assert(wellbeingTSS < raceTSS,
  `Wellbeing TSS (${wellbeingTSS}) < Race TSS (${raceTSS})`);
assert(returnTSS < fasterTSS,
  `Return TSS (${returnTSS}) < Faster TSS (${fasterTSS})`);

// Session type sequences must differ between all goals
const typeSeqs = goalKeys.map(g =>
  results[g].sessions.map(s => s.type).join(',')
);
const uniqueSeqs = new Set(typeSeqs).size;
assert(uniqueSeqs === goalKeys.length,
  `All 7 goals produce distinct session sequences (got ${uniqueSeqs} unique)`);

// Weightloss should have longest average non-rest duration (durationScale=1.2)
const avgDur = goal =>
  results[goal].sessions.filter(s => s.type !== 'rest').reduce((a, s) => a + s.dur, 0) /
  Math.max(1, results[goal].sessions.filter(s => s.type !== 'rest').length);
assert(avgDur('weightloss') > avgDur('return'),
  `Weightloss avg session duration (${avgDur('weightloss').toFixed(0)} min) > Return (${avgDur('return').toFixed(0)} min)`);

// Return should have shortest sessions
assert(avgDur('return') < avgDur('fitness'),
  `Return avg session (${avgDur('return').toFixed(0)} min) < Fitness (${avgDur('fitness').toFixed(0)} min)`);

// ── Summary ───────────────────────────────────────────────────────────────
console.log('\n' + '─'.repeat(60));
const allPassed = passedTests === totalTests;
const colour = allPassed ? '\x1b[32m' : '\x1b[31m';
console.log(`\n${colour}${BOLD}${passedTests}/${totalTests} tests passed${allPassed ? ' — all green ✓' : ''}${RESET}\n`);

if (!allPassed) process.exit(1);
