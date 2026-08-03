import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ── Types ─────────────────────────────────────────────────────────────────

export interface RiderProfile {
  id: string;
  name: string;
  age: string;
  sex: string;
  weight: string;
  weightUnit: 'kg' | 'lbs';
  ftp: string;
  // Training background
  trainingBackground: string;
  // Goals
  goal: string;
  targetEvent: string;
  // Your life
  weeklyHours: string;
  daysAvailable: string[];
  workPattern: string;
  familyResponsibilities: string;
  bestTimeOfDay: string;
  interruptionFrequency: string;
  // Preferences
  indoorOnly: boolean;
  zwiftUser: boolean;
  // Wellbeing (all optional / private)
  wellbeingToday?: string;
  cyclingPurpose?: string;
  // Menstrual-cycle support (optional, private)
  cycleAwareCoaching?: boolean;
  cyclePhase?: string;
  cycleSymptoms?: string[];
}

export interface WorkoutInterval {
  label: string;
  durationMins: number;
  wattsMin: number;
  wattsMax: number;
  cadenceMin: number;
  cadenceMax: number;
  isRecovery: boolean;
  description: string;
}

export type WorkoutType = 'endurance' | 'tempo' | 'threshold' | 'vo2max' | 'recovery' | 'rest';

export interface Workout {
  id: string;
  date: string;
  title: string;
  type: WorkoutType;
  durationMins: number;
  tss: number;
  coachNotes: string;
  warmup: WorkoutInterval;
  intervals: WorkoutInterval[];
  cooldown: WorkoutInterval;
  nutritionNotes: string;
  estimatedIF: number;
}

export interface CompletedRide {
  workoutId: string;
  date: string;
  feeling: string;
  notes: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'coach';
  content: string;
  timestamp: number;
}

interface AppContextType {
  isLoading: boolean;
  isLoggedIn: boolean;
  email: string;
  profile: RiderProfile | null;
  workouts: Workout[];
  completedRides: CompletedRide[];
  chatMessages: ChatMessage[];
  login: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  saveProfile: (profile: RiderProfile) => Promise<void>;
  completeRide: (workoutId: string, feeling: string, notes: string) => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
  isRideCompleted: (workoutId: string) => boolean;
  getWorkoutForDate: (date: string) => Workout | undefined;
}

const AppContext = createContext<AppContextType | null>(null);

// ── Zone helpers ──────────────────────────────────────────────────────────

function mkInterval(
  label: string,
  durationMins: number,
  ftp: number,
  pMin: number,
  pMax: number,
  cadMin: number,
  cadMax: number,
  isRecovery: boolean,
  description: string
): WorkoutInterval {
  return {
    label,
    durationMins,
    wattsMin: Math.round(ftp * pMin),
    wattsMax: Math.round(ftp * pMax),
    cadenceMin: cadMin,
    cadenceMax: cadMax,
    isRecovery,
    description,
  };
}

function tss(mins: number, IF: number): number {
  return Math.round((mins / 60) * IF * IF * 100);
}

// ── Workout builders ──────────────────────────────────────────────────────
// All durations are validated before building so no interval can be ≤ 0.

function buildWorkout(date: string, type: WorkoutType, ftp: number, rawDur: number): Workout {
  const id = `${date}-${type}`;
  const empty = mkInterval('–', 0, ftp, 0, 0, 80, 90, false, '');

  if (type === 'rest') {
    return {
      id, date, title: 'Rest Day', type, durationMins: 0, tss: 0,
      coachNotes: 'Full rest day. Light walking is fine. Focus on sleep, hydration, and nutrition. Your body adapts during recovery — not during the ride.',
      warmup: empty, intervals: [], cooldown: empty,
      nutritionNotes: 'Normal meals. Prioritise protein to support muscle repair.',
      estimatedIF: 0,
    };
  }

  switch (type) {
    case 'recovery': {
      // Structure: 5 warmup + block + 10 cooldown. Total ≥ 20 min, ≤ 45 min.
      const dur = Math.max(20, Math.min(rawDur, 45));
      const block = Math.max(5, dur - 15);
      const IF = 0.50;
      return {
        id, date, title: 'Recovery Ride', type,
        durationMins: dur, tss: tss(dur, IF), estimatedIF: IF,
        coachNotes: 'Genuinely easy — lower than you think you need. This clears fatigue and primes you for the next session. No matter how good you feel, do NOT add intensity.',
        warmup:    mkInterval('Easy Start',     5,     ftp, 0.42, 0.52, 80,  90,  false, 'Very easy spin to get the legs turning'),
        intervals: [mkInterval('Recovery Block', block, ftp, 0.42, 0.55, 80,  95,  false, 'Zone 1 only. Conversational pace — if HR rises, ease off.')],
        cooldown:  mkInterval('Wind Down',      10,    ftp, 0.38, 0.48, 75,  85,  false, 'Slower than the rest of the ride'),
        nutritionNotes: 'Light snack 60 min before. Water only for rides under 45 min.',
      };
    }

    case 'endurance': {
      // Structure: 10 warmup + main block + 10 cooldown. Total ≥ 30 min.
      const dur = Math.max(30, rawDur);
      const block = Math.max(10, dur - 20);
      const IF = 0.65;
      return {
        id, date, title: 'Endurance Ride', type,
        durationMins: dur, tss: tss(dur, IF), estimatedIF: IF,
        coachNotes: 'Zone 2 is the foundation of your fitness. Keep it easy — if you feel great, resist the urge to push. Consistent Zone 2 training builds massive aerobic capacity over time.',
        warmup:    mkInterval('Warm Up',        10,    ftp, 0.44, 0.55, 85,  95,  false, 'Easy spin, gradually build'),
        intervals: [mkInterval('Endurance Block', block, ftp, 0.56, 0.75, 85,  95,  false, 'Steady Zone 2. You should be able to hold a full conversation.')],
        cooldown:  mkInterval('Cool Down',      10,    ftp, 0.44, 0.55, 80,  90,  false, 'Spin easy, no effort'),
        nutritionNotes: 'Hydrate every 15 min. Rides over 90 min: 30–60 g carbs per hour.',
      };
    }

    case 'tempo': {
      // Structure: 15 warmup + 3 blocks + 2 recovery spins (5 min each) + 10 cooldown.
      // Min feasible = 15 + 3×8 + 10 + 10 = 59 → we enforce ≥ 45, blocks scale.
      const dur = Math.max(45, rawDur);
      // Available for work blocks after warmup/cooldown/recovery: dur - 15 - 10 - 10 = dur - 35
      // Divided into 3 equal blocks (min 5 min each)
      const block = Math.max(5, Math.floor((dur - 35) / 3));
      const IF = 0.83;
      return {
        id, date, title: 'Tempo Ride', type,
        durationMins: dur, tss: tss(dur, IF), estimatedIF: IF,
        coachNotes: 'Comfortably hard. You can speak in short sentences but not hold a conversation. Find a steady rhythm and hold it — avoid surging.',
        warmup: mkInterval('Warm Up', 15, ftp, 0.44, 0.55, 85, 95, false, 'Easy spin with 3×30 s pickups at the end'),
        intervals: [
          mkInterval('Tempo Block 1', block, ftp, 0.76, 0.90, 85, 95, false, 'Steady Zone 3 — find the rhythm'),
          mkInterval('Recovery',      5,     ftp, 0.44, 0.55, 85, 95, true,  'Easy spin, let breathing settle'),
          mkInterval('Tempo Block 2', block, ftp, 0.76, 0.90, 85, 95, false, 'Same effort as Block 1'),
          mkInterval('Recovery',      5,     ftp, 0.44, 0.55, 85, 95, true,  'Easy spin'),
          mkInterval('Tempo Block 3', block, ftp, 0.76, 0.90, 85, 95, false, 'Finish strong — match Block 1'),
        ],
        cooldown: mkInterval('Cool Down', 10, ftp, 0.44, 0.55, 80, 90, false, 'Easy spin'),
        nutritionNotes: '20–30 g carbs 30 min before. 30–60 g/hr during. Recovery meal within 45 min after.',
      };
    }

    case 'threshold': {
      // Structure: 15 warmup + N×10 min intervals + (N-1)×5 min recovery + 10 cooldown.
      // 2 reps: 15 + 20 + 5 + 10 = 50 min minimum.
      // 3 reps: 15 + 30 + 10 + 10 = 65 min minimum.
      const dur = Math.max(50, rawDur);
      const reps = dur >= 65 ? 3 : 2;
      const IF = 0.96;
      const ints: WorkoutInterval[] = [];
      for (let i = 0; i < reps; i++) {
        ints.push(mkInterval(
          `Threshold ${i + 1}`, 10, ftp, 0.91, 1.05, 85, 95, false,
          i === 0 ? 'Zone 4 — right at your FTP. Find the edge.' :
          i === reps - 1 ? 'Last one — give everything you have left.' :
          'Match interval 1 exactly.',
        ));
        if (i < reps - 1) {
          ints.push(mkInterval('Recovery', 5, ftp, 0.44, 0.55, 85, 95, true, 'Genuine recovery — do not cut short'));
        }
      }
      return {
        id, date, title: 'Threshold Intervals', type,
        durationMins: dur, tss: tss(dur, IF), estimatedIF: IF,
        coachNotes: 'This is the key session. Threshold intervals are your primary fitness driver. Hold the power when it gets uncomfortable — especially the second half of each interval.',
        warmup:   mkInterval('Warm Up',   15, ftp, 0.44, 0.55, 85, 95, false, 'Easy spin with 3×1 min at threshold to prime the engine'),
        intervals: ints,
        cooldown: mkInterval('Cool Down', 10, ftp, 0.44, 0.55, 80, 90, false, 'Easy spin, flush the legs'),
        nutritionNotes: 'Proper meal 2–3 h before. 60 g carbs/hr during. Full recovery meal within 45 min after.',
      };
    }

    case 'vo2max': {
      // Structure: 20 warmup + N×(4 min on + 4 min off) + 10 cooldown.
      // 4 reps: 20 + 32 + 10 = 62 min. 5 reps: 20 + 40 + 10 = 70 min.
      const dur = Math.max(62, rawDur);
      const reps = dur >= 70 ? 5 : 4;
      const IF = 1.10;
      const ints: WorkoutInterval[] = [];
      for (let i = 0; i < reps; i++) {
        ints.push(mkInterval(
          `VO2 Interval ${i + 1}`, 4, ftp, 1.06, 1.20, 90, 110, false,
          i === reps - 1 ? 'Last one — empty the tank completely.' : 'Zone 5 — all out for 4 minutes.',
        ));
        ints.push(mkInterval('Full Recovery', 4, ftp, 0.44, 0.55, 80, 90, true, 'Complete rest. The recovery IS part of the workout.'));
      }
      return {
        id, date, title: 'VO2max Intervals', type,
        durationMins: dur, tss: tss(dur, IF), estimatedIF: IF,
        coachNotes: 'Short, brutal, and worth every second. Rest fully between efforts — the recovery enables the next interval. Expect genuine discomfort.',
        warmup:   mkInterval('Warm Up',   20, ftp, 0.44, 0.55, 90, 100, false, 'Build gradually with 3×1 min Zone 5 at the end to prime the engine'),
        intervals: ints,
        cooldown: mkInterval('Cool Down', 10, ftp, 0.44, 0.55, 80, 90,  false, 'Easy spin — you earned it'),
        nutritionNotes: 'Digestible carbs 1–2 h before. Optional caffeine 45 min before. Recovery meal immediately after.',
      };
    }

    default:
      return buildWorkout(date, 'endurance', ftp, rawDur);
  }
}

// ── Plan generation ───────────────────────────────────────────────────────

const DAY_MAP: Record<string, number> = {
  Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4,
  Friday: 5, Saturday: 6, Sunday: 0,
};

// Mon-first sort helper: treat Sunday(0) as 7 so it comes last
function monFirst(d: number) { return d === 0 ? 7 : d; }

function getMondayOfWeek(d: Date): Date {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  const day = r.getDay();
  r.setDate(r.getDate() - (day === 0 ? 6 : day - 1));
  return r;
}

function isHard(t: WorkoutType): boolean {
  return t === 'threshold' || t === 'vo2max' || t === 'tempo';
}

// Session templates ordered by priority (first N sessions used when rider has N days)
// The order matters: we take the first N and then space them across available days.
const GOAL_TEMPLATES: Record<string, WorkoutType[]> = {
  faster:      ['threshold', 'vo2max',    'endurance', 'recovery', 'tempo',     'endurance', 'recovery'],
  fitness:     ['endurance', 'threshold', 'recovery',  'tempo',    'endurance', 'recovery',  'endurance'],
  event:       ['threshold', 'endurance', 'tempo',     'recovery', 'vo2max',    'endurance', 'recovery'],
  return:      ['endurance', 'recovery',  'endurance', 'recovery', 'endurance', 'rest',      'rest'],
  wellbeing:   ['endurance', 'endurance', 'recovery',  'tempo',    'endurance', 'recovery',  'rest'],
  consistency: ['endurance', 'tempo',     'recovery',  'endurance','endurance', 'recovery',  'rest'],
};

// Beginners / returning riders get a gentler template regardless of stated goal
const GENTLE_TEMPLATE: WorkoutType[] = [
  'endurance', 'recovery', 'endurance', 'recovery', 'endurance', 'rest', 'rest',
];

function getGoalTemplate(profile: RiderProfile): WorkoutType[] {
  const bg = profile.trainingBackground;
  if (bg === 'new' || bg === 'returning') return GENTLE_TEMPLATE;
  return GOAL_TEMPLATES[profile.goal] ?? GOAL_TEMPLATES['fitness'];
}

// Minimum feasible total duration per type (minutes)
const TYPE_MIN_DUR: Partial<Record<WorkoutType, number>> = {
  recovery: 20, endurance: 30, tempo: 45, threshold: 50, vo2max: 62,
};

// Scale average duration per type
function scaleDuration(type: WorkoutType, avgMins: number): number {
  let d: number;
  switch (type) {
    case 'recovery':  d = Math.min(Math.round(avgMins * 0.6), 45); break;
    case 'endurance': d = Math.round(avgMins * 1.2); break;
    case 'tempo':     d = avgMins; break;
    case 'threshold': d = Math.min(avgMins, 90); break;
    case 'vo2max':    d = Math.min(avgMins, 75); break;
    default: d = avgMins;
  }
  const min = TYPE_MIN_DUR[type] ?? 20;
  return Math.max(d, min);
}

// Interleave hard/easy sessions so no two hard days are adjacent in the week
function spaceSessionsAcrossDays(
  sortedDays: number[],  // Mon-first sorted JS day indices
  sessions: WorkoutType[]
): WorkoutType[] {
  const hard = sessions.filter(isHard);
  const easy = sessions.filter(t => !isHard(t));

  // Build interleaved order: easy → hard → easy → hard …
  const interleaved: WorkoutType[] = [];
  let hi = 0, ei = 0;
  while (ei < easy.length || hi < hard.length) {
    if (ei < easy.length) interleaved.push(easy[ei++]);
    if (hi < hard.length) interleaved.push(hard[hi++]);
  }

  // Assign to days in sorted order
  const schedule: WorkoutType[] = Array(7).fill('rest') as WorkoutType[];
  sortedDays.forEach((day, i) => {
    if (i < interleaved.length) schedule[day] = interleaved[i];
  });
  return schedule;
}

function generateWeekWorkouts(profile: RiderProfile, weekStart: Date): Workout[] {
  const ftp = Math.max(100, parseInt(profile.ftp) || 200);
  const weeklyHours = Math.max(0.5, parseFloat(profile.weeklyHours) || 5);

  let avail = profile.daysAvailable
    .map(d => DAY_MAP[d])
    .filter((i): i is number => i !== undefined);
  if (avail.length === 0) avail = [1, 3, 6]; // Mon/Wed/Sat default

  const sortedDays = [...avail].sort((a, b) => monFirst(a) - monFirst(b));
  const nDays = sortedDays.length;
  const avgMins = Math.round((weeklyHours * 60) / nDays);

  const template = getGoalTemplate(profile);
  const selected = template.slice(0, nDays);
  const schedule = spaceSessionsAcrossDays(sortedDays, selected);

  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + i);
    const dateStr = date.toISOString().split('T')[0];
    const type = schedule[date.getDay()];
    const dur = type === 'rest' ? 0 : scaleDuration(type, avgMins);
    return buildWorkout(dateStr, type, ftp, dur);
  });
}

// Refresh plan if current week or (from Thursday) next week are not covered.
// Returns updated array, or null if nothing changed.
function refreshPlanIfNeeded(
  profile: RiderProfile,
  existing: Workout[]
): Workout[] | null {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thisMonday = getMondayOfWeek(today);
  const nextMonday = new Date(thisMonday);
  nextMonday.setDate(thisMonday.getDate() + 7);
  const afterNextMonday = new Date(nextMonday);
  afterNextMonday.setDate(nextMonday.getDate() + 7);

  const thisWeekStr   = thisMonday.toISOString().split('T')[0];
  const nextWeekStr   = nextMonday.toISOString().split('T')[0];
  const afterNextStr  = afterNextMonday.toISOString().split('T')[0];

  const covered = new Set(existing.map(w => w.date));

  const thisWeekMissing = !covered.has(thisWeekStr);
  const dow = today.getDay();
  const isThursdayOrLater = dow === 0 || dow >= 4;
  const nextWeekMissing = !covered.has(nextWeekStr);

  const needThis = thisWeekMissing;
  const needNext = isThursdayOrLater && nextWeekMissing;

  if (!needThis && !needNext) return null;

  // Keep everything outside the windows we're (re)generating
  let updated = existing.filter(w => {
    if (needThis && w.date >= thisWeekStr && w.date < nextWeekStr) return false;
    if (needNext && w.date >= nextWeekStr && w.date < afterNextStr) return false;
    return true;
  });

  if (needThis)  updated.push(...generateWeekWorkouts(profile, thisMonday));
  if (needNext)  updated.push(...generateWeekWorkouts(profile, nextMonday));

  updated.sort((a, b) => a.date.localeCompare(b.date));
  return updated;
}

// ── Coach chat responses ──────────────────────────────────────────────────

function coachReply(message: string, profile: RiderProfile | null): string {
  const name = profile?.name?.split(' ')[0] ?? 'rider';
  const m = message.toLowerCase();

  // Wellbeing & mental health — always respond with warmth first
  if (/stress|stressed|anxious|overwhelmed|burned out|burn out/.test(m))
    return `${name}, I hear you. When life feels overwhelming, even getting on the bike — however briefly — can help. But I'd never push you to train through that. If you need to step back, step back. Riding should add to your life, not add pressure. What would feel manageable right now?`;
  if (/low motivation|can't be bothered|no motivation|unmotivated|don't feel like/.test(m))
    return `That feeling is completely normal — every rider has weeks like this. You don't need to feel motivated to go; motivation often follows action. Try a short, easy ride with no goals. Just turn the pedals. If you still want to stop after 10 minutes, stop. No guilt.`;
  if (/mental health|mental wellbeing|mood|anxious|depression|feeling down|feeling low/.test(m))
    return `Thank you for sharing that with me, ${name}. Cycling can be genuinely powerful for mental wellbeing — the rhythm, the fresh air, the sense of control. I'll keep your plan gentle on the hard days. You don't have to earn rest, and you never have to train when you're struggling. I'm always here.`;
  if (/cycle|period|menstrual|hormones|pms|luteal|follicular|ovulation/.test(m))
    return `Your cycle is real training data, ${name}. In the follicular phase (week 1–2) you'll often feel stronger and recover faster — ideal for harder sessions. Around ovulation, energy peaks. In the luteal phase (week 3–4) and during your period, fatigue, cramps and lower perceived effort threshold are all normal. I'll adapt your plan around this when I can. The most important thing: listen to your body, not your ego.`;
  if (/tired|fatigue|exhausted|wrecked|dead legs/.test(m))
    return `${name}, fatigue is data and it matters. I'm dialling back your next session. Aim for 8+ hours of sleep, stay hydrated, and make sure you're eating enough. Adaptation happens during recovery, not during the ride — you are not failing by resting.`;
  if (/ftp|fitness test|power test/.test(m))
    return `Good time to think about testing. After 4–6 weeks of consistent training your gains will be measurable. Classic protocol: 20-min warm-up, then hold the highest average power you can sustain for 20 minutes. Multiply by 0.95 — that's your new FTP.`;
  if (/race|event|goal|target/.test(m))
    return `${profile?.targetEvent ? `Your target is ${profile.targetEvent}. ` : ''}Every session — even the easy ones — is building toward that. Trust the structure and stay consistent.`;
  if (/pain|hurt|injury|ache|sore knee|sore hip/.test(m))
    return `Don't push through pain. There's a difference between training discomfort and injury. Sharp or localised pain: take the day off. Rest is training, not failure. Where does it hurt?`;
  if (/weight|lose|lighter|lean|diet/.test(m))
    return `Don't undereat on training days — it tanks performance and stalls recovery. Focus on protein, complex carbs around workouts, and vegetables. Sustainable body composition follows fitness, not the other way around.`;
  if (/zwift|indoor|trainer|turbo/.test(m))
    return `${profile?.zwiftUser ? 'As a Zwift rider you know this: ' : ''}Indoor training is incredibly efficient — no coasting, no traffic. Just the work. Calibrate your trainer regularly for accurate power data.`;
  if (/zone 2|z2|easy ride|base/.test(m))
    return `Zone 2 is the backbone of endurance fitness. It builds mitochondrial density and fat oxidation. Most riders go too hard on easy days and pay for it on hard days. Keep it genuinely easy.`;
  if (/skip|miss|can't ride|no time|busy|kids|family|work/.test(m))
    return `Life comes first, ${name}. One missed session won't derail your fitness — and I'd never want you to feel guilty for being a parent, a partner, or a person. Pick up the plan where it is and carry on. Consistency over perfection, always.`;
  if (/hi|hello|hey|good morning|good afternoon|good evening/.test(m))
    return `Hey ${name}! How's training going? I'm here to help with workouts, answer plan questions, or talk through anything on your mind — training or otherwise.`;
  if (/nutrition|eat|food|carbs|protein|fuel/.test(m))
    return `Fuelling right is as important as training. Under 90 min you can often ride with just a small snack. Longer: 30–60g carbs/hr. Post-ride: protein + carbs within 45 minutes for optimal recovery.`;
  if (/cadence|rpm|spin|pedaling/.test(m))
    return `Cadence is a tool. Higher (90–100 rpm) reduces muscular stress and improves cardiovascular efficiency. Lower (70–80 rpm) builds strength. I prescribe targets in your workouts — stick to them for the intended stimulus.`;
  if (/sleep|sleeping|insomnia/.test(m))
    return `Sleep is the single most powerful recovery tool you have, ${name}. 7–9 hours is the target. If life is disrupting your sleep, I'll reduce training load — tired muscles don't adapt well. Protect your sleep window as much as you can.`;
  if (/busy|overwhelmed|juggling|balance/.test(m))
    return `You're doing a lot, ${name}. Your plan is built around your real life — not an idealised version of it. Short sessions still count. Imperfect consistency beats perfect inconsistency every time.`;

  const defaults = [
    `Consistency is the most underrated variable, ${name}. Show up for the easy days, execute the hard days well, and let recovery work. Fitness follows.`,
    `Every session has a purpose — even the easy ones are building your engine. Trust the plan.`,
    `I'm watching your training load closely. Keep communicating like this — the more context I have, the better I can tune your plan. How's your sleep been?`,
    `${name}, you're building something real. Fitness isn't linear — there will be hard weeks and breakthrough weeks. Stay patient with the process.`,
    `Remember why you started. Whether it's performance, wellbeing, or just time for yourself — it all counts. I'm here for all of it.`,
  ];
  return defaults[Math.floor(Math.random() * defaults.length)];
}

// ── Provider ──────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [profile, setProfile] = useState<RiderProfile | null>(null);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [completedRides, setCompletedRides] = useState<CompletedRide[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [loggedIn, em, prof, wkts, rides, msgs] = await Promise.all([
          AsyncStorage.getItem('isLoggedIn'),
          AsyncStorage.getItem('email'),
          AsyncStorage.getItem('profile'),
          AsyncStorage.getItem('workouts'),
          AsyncStorage.getItem('completedRides'),
          AsyncStorage.getItem('chatMessages'),
        ]);
        if (loggedIn === 'true') setIsLoggedIn(true);
        if (em) setEmail(em);

        const parsedProfile: RiderProfile | null = prof ? JSON.parse(prof) : null;
        let loadedWorkouts: Workout[] = wkts ? JSON.parse(wkts) : [];

        if (parsedProfile) {
          setProfile(parsedProfile);
          // Roll plan forward if current week or (Thu+) next week are missing
          const refreshed = refreshPlanIfNeeded(parsedProfile, loadedWorkouts);
          if (refreshed) {
            loadedWorkouts = refreshed;
            await AsyncStorage.setItem('workouts', JSON.stringify(refreshed));
          }
        }

        setWorkouts(loadedWorkouts);
        if (rides) setCompletedRides(JSON.parse(rides));
        if (msgs)  setChatMessages(JSON.parse(msgs));
      } catch (_) { /* ignore */ }
      setIsLoading(false);
    })();
  }, []);

  async function login(em: string) {
    await AsyncStorage.multiSet([['isLoggedIn', 'true'], ['email', em]]);
    setIsLoggedIn(true);
    setEmail(em);
  }

  async function logout() {
    await AsyncStorage.multiRemove(['isLoggedIn', 'email', 'profile', 'workouts', 'completedRides', 'chatMessages']);
    setIsLoggedIn(false);
    setEmail('');
    setProfile(null);
    setWorkouts([]);
    setCompletedRides([]);
    setChatMessages([]);
  }

  async function saveProfile(p: RiderProfile) {
    await AsyncStorage.setItem('profile', JSON.stringify(p));
    setProfile(p);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const thisMonday = getMondayOfWeek(today);
    const nextMonday = new Date(thisMonday);
    nextMonday.setDate(thisMonday.getDate() + 7);
    const afterNextMonday = new Date(nextMonday);
    afterNextMonday.setDate(nextMonday.getDate() + 7);

    const thisWeekStr  = thisMonday.toISOString().split('T')[0];
    const afterNextStr = afterNextMonday.toISOString().split('T')[0];

    // Keep completed-ride history from before this week; replace current + next week
    const historical = workouts.filter(
      w => w.date < thisWeekStr || w.date >= afterNextStr
    );

    const fresh = [
      ...generateWeekWorkouts(p, thisMonday),
      ...generateWeekWorkouts(p, nextMonday),
    ];

    const all = [...historical, ...fresh].sort((a, b) => a.date.localeCompare(b.date));
    await AsyncStorage.setItem('workouts', JSON.stringify(all));
    setWorkouts(all);
  }

  function isRideCompleted(workoutId: string) {
    return completedRides.some(r => r.workoutId === workoutId);
  }

  async function completeRide(workoutId: string, feeling: string, notes: string) {
    const ride: CompletedRide = {
      workoutId, feeling, notes,
      date: new Date().toISOString().split('T')[0],
    };
    const updated = [...completedRides, ride];
    setCompletedRides(updated);
    await AsyncStorage.setItem('completedRides', JSON.stringify(updated));
  }

  function getWorkoutForDate(date: string) {
    return workouts.find(w => w.date === date);
  }

  async function sendMessage(content: string) {
    const uid = `${Date.now()}${Math.random().toString(36).substr(2, 6)}`;
    const userMsg: ChatMessage = { id: uid, role: 'user', content, timestamp: Date.now() };
    const withUser = [...chatMessages, userMsg];
    setChatMessages(withUser);
    await AsyncStorage.setItem('chatMessages', JSON.stringify(withUser));

    setTimeout(async () => {
      const cid = `${Date.now()}${Math.random().toString(36).substr(2, 6)}`;
      const coachMsg: ChatMessage = {
        id: cid, role: 'coach',
        content: coachReply(content, profile),
        timestamp: Date.now(),
      };
      setChatMessages(prev => {
        const updated = [...prev, coachMsg];
        AsyncStorage.setItem('chatMessages', JSON.stringify(updated)).catch(() => {});
        return updated;
      });
    }, 1200);
  }

  return (
    <AppContext.Provider value={{
      isLoading, isLoggedIn, email, profile, workouts, completedRides, chatMessages,
      login, logout, saveProfile, completeRide, sendMessage, isRideCompleted, getWorkoutForDate,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextType {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
