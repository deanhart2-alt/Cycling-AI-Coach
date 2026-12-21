/**
 * POST /api/coach
 *
 * Accepts the assembled CoachContext from the mobile app and the rider's
 * current message, calls the LLM, and returns a grounded coaching reply.
 *
 * The LLM is explicitly instructed to use ONLY the data provided in context —
 * no FTP, workout details, ride history, or health information is invented.
 */

import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { logger } from "../lib/logger";

const coachRouter = Router();

// ── Request validation ────────────────────────────────────────────────────

const WorkoutIntervalSchema = z.object({
  label: z.string(),
  durationMins: z.number(),
  wattsMin: z.number(),
  wattsMax: z.number(),
  cadenceMin: z.number(),
  cadenceMax: z.number(),
  isRecovery: z.boolean(),
  description: z.string(),
});

const WorkoutSchema = z.object({
  id: z.string(),
  date: z.string(),
  title: z.string(),
  type: z.enum(["endurance", "tempo", "threshold", "vo2max", "recovery", "rest"]),
  durationMins: z.number(),
  tss: z.number(),
  coachNotes: z.string(),
  coachingObjective: z.string(),
  warmup: WorkoutIntervalSchema,
  intervals: z.array(WorkoutIntervalSchema),
  cooldown: WorkoutIntervalSchema,
  nutritionNotes: z.string(),
  recoveryAdvice: z.string(),
  estimatedIF: z.number(),
});

const CompletedRideSchema = z.object({
  id: z.string().optional(),
  workoutId: z.string(),
  date: z.string(),
  title: z.string().optional(),
  type: z.enum(["endurance", "tempo", "threshold", "vo2max", "recovery", "rest"]).optional(),
  durationMins: z.number().optional(),
  distanceKm: z.number().optional(),
  avgPowerWatts: z.number().optional(),
  avgHeartRate: z.number().optional(),
  tss: z.number().optional(),
  feeling: z.string(),
  notes: z.string(),
  rpe: z.number().optional(),
  structuredFeeling: z.string().optional(),
  source: z.enum(["planned", "manual"]).optional(),
});

const PeriodSummarySchema = z.object({
  startDate: z.string(),
  endDate: z.string(),
  completedCount: z.number(),
  plannedRemainingCount: z.number(),
  missedCount: z.number(),
  totalDurationMins: z.number(),
  totalDistanceKm: z.number(),
  totalTss: z.number(),
  avgRpe: z.number().nullable(),
  avgPowerWatts: z.number().nullable(),
  avgHeartRate: z.number().nullable(),
});

const HistorySummarySchema = z.object({
  last7Days: PeriodSummarySchema,
  last30Days: PeriodSummarySchema,
});

const ChatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(["user", "coach"]),
  content: z.string(),
  timestamp: z.number(),
});

const RiderProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  age: z.string(),
  sex: z.string(),
  weight: z.string(),
  weightUnit: z.enum(["kg", "lbs"]),
  ftp: z.string(),
  trainingBackground: z.string(),
  goal: z.string(),
  targetEvent: z.string(),
  weeklyHours: z.string(),
  daysAvailable: z.array(z.string()),
  workPattern: z.string(),
  familyResponsibilities: z.string(),
  bestTimeOfDay: z.string(),
  interruptionFrequency: z.string(),
  indoorOnly: z.boolean(),
  zwiftUser: z.boolean(),
  wellbeingToday: z.string().optional(),
  cyclingPurpose: z.string().optional(),
  cycleAwareCoaching: z.boolean().optional(),
  cyclePhase: z.string().optional(),
  cycleSymptoms: z.array(z.string()).optional(),
});

const DailyCheckinSchema = z.object({
  date: z.string(),
  energy: z.enum(["great", "good", "tired", "not_feeling"]),
  sleep: z.enum(["poor", "ok", "good"]).optional(),
  fatigue: z.enum(["low", "moderate", "high"]).optional(),
  stress: z.enum(["low", "moderate", "high"]).optional(),
  availableMins: z.number().min(5).max(360).optional(),
  healthFlag: z.enum(["none", "mild_illness", "fever_or_sick", "pain_or_injury"]).optional(),
  cycleSymptoms: z.array(z.string()).optional(),
});

const CoachContextSchema = z.object({
  today: z.string(),
  profile: RiderProfileSchema.nullable(),
  todayWorkout: WorkoutSchema.nullable(),
  weekWorkouts: z.array(WorkoutSchema),
  completedRides: z.array(CompletedRideSchema),
  recentChat: z.array(ChatMessageSchema),
  todayCheckin: DailyCheckinSchema.nullable().optional(),
  historySummary: HistorySummarySchema.optional(),
});

const ProposedChangeSchema = z.object({
  action: z.enum([
    "shorten",
    "reduce_intensity",
    "replace_with_recovery",
    "replace_with_rest",
    "reschedule",
  ]),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  swapWithDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  newType: z.enum(["endurance", "tempo", "threshold", "vo2max", "recovery", "rest"]).optional(),
  newDurationMins: z.number().min(0).max(240).optional(),
  title: z.string().min(3).max(100),
  reason: z.string().min(3).max(300),
  safetyNotice: z.string().max(300).optional(),
});

/**
 * Extracts and validates an optional <proposed_change>{...}</proposed_change>
 * block from the LLM response and returns the cleaned human-readable reply.
 */
function extractProposedChange(raw: string): {
  reply: string;
  proposedChange?: z.infer<typeof ProposedChangeSchema>;
} {
  const match = raw.match(/<proposed_change>\s*([\s\S]*?)\s*<\/proposed_change>/i);
  if (!match) return { reply: raw.trim() };

  const cleanedReply = raw.replace(match[0], "").trim();
  try {
    const parsedJson = JSON.parse(match[1]);
    const validated = ProposedChangeSchema.safeParse(parsedJson);
    if (validated.success) {
      return {
        reply: cleanedReply || validated.data.reason,
        proposedChange: validated.data,
      };
    }
  } catch {
    // Ignore malformed proposal JSON; still strip the raw tag from visible reply
  }
  return { reply: cleanedReply || raw.trim() };
}

const CoachRequestSchema = z.object({
  message: z.string().min(1).max(2000),
  context: CoachContextSchema,
});

// ── Context formatting ────────────────────────────────────────────────────

function fmtWatts(lo: number, hi: number): string {
  return lo === hi ? `${lo}w` : `${lo}–${hi}w`;
}

function fmtInterval(iv: z.infer<typeof WorkoutIntervalSchema>): string {
  const watts = fmtWatts(iv.wattsMin, iv.wattsMax);
  const cad = `${iv.cadenceMin}–${iv.cadenceMax} rpm`;
  return `  • ${iv.label}: ${iv.durationMins} min @ ${watts}, ${cad}${iv.isRecovery ? " (recovery)" : ""}`;
}

function fmtWorkout(w: z.infer<typeof WorkoutSchema>, isToday = false): string {
  if (w.type === "rest") return `${w.date}${isToday ? " (TODAY)" : ""}: Rest day`;

  const lines: string[] = [
    `${w.date}${isToday ? " (TODAY)" : ""}: ${w.title}`,
    `  Type: ${w.type} | ${w.durationMins} min | TSS ${w.tss} | IF ${w.estimatedIF.toFixed(2)}`,
    `  Goal: ${w.coachNotes}`,
    `  Objective: ${w.coachingObjective}`,
    `  Warmup: ${fmtInterval(w.warmup)}`,
  ];

  if (w.intervals.length > 0) {
    lines.push("  Main set:");
    w.intervals.forEach((iv: z.infer<typeof WorkoutIntervalSchema>) => lines.push(fmtInterval(iv)));
  }

  lines.push(`  Cooldown: ${fmtInterval(w.cooldown)}`);
  lines.push(`  Nutrition: ${w.nutritionNotes}`);
  lines.push(`  Recovery: ${w.recoveryAdvice}`);

  return lines.join("\n");
}

function fmtCompletedRide(r: z.infer<typeof CompletedRideSchema>): string {
  const parts = [`Date: ${r.date}`];
  if (r.title) parts.push(`Ride: ${r.title}`);
  if (r.source === "manual") parts.push("(manual)");
  if (r.durationMins !== undefined) parts.push(`${r.durationMins} min`);
  if (r.distanceKm !== undefined) parts.push(`${r.distanceKm} km`);
  if (r.avgPowerWatts !== undefined) parts.push(`${r.avgPowerWatts}w avg`);
  if (r.avgHeartRate !== undefined) parts.push(`${r.avgHeartRate} bpm`);
  if (r.tss !== undefined) parts.push(`TSS ${r.tss}`);
  parts.push(`Feeling: ${r.feeling}`);
  if (r.rpe !== undefined) parts.push(`RPE: ${r.rpe}/10`);
  if (r.structuredFeeling) parts.push(`Structured feeling: ${r.structuredFeeling}`);
  if (r.notes) parts.push(`Notes: ${r.notes}`);
  return parts.join(" | ");
}

function buildContextBlock(ctx: z.infer<typeof CoachContextSchema>): string {
  const sections: string[] = [];

  // ── Rider profile ──────────────────────────────────────────────────────
  if (ctx.profile) {
    const p = ctx.profile;
    const ftpNum = parseInt(p.ftp, 10);
    const profileLines = [
      `Name: ${p.name}`,
      `Age: ${p.age} | Sex: ${p.sex} | Weight: ${p.weight} ${p.weightUnit}`,
      `FTP: ${isNaN(ftpNum) ? "not set" : `${ftpNum}w`}`,
      `Goal: ${p.goal}${p.targetEvent ? ` | Target event: ${p.targetEvent}` : ""}`,
      `Training background: ${p.trainingBackground}`,
      `Weekly hours available: ${p.weeklyHours}`,
      `Available days: ${p.daysAvailable.join(", ")}`,
      `Best time to ride: ${p.bestTimeOfDay}`,
      `Work pattern: ${p.workPattern}`,
      `Family responsibilities: ${p.familyResponsibilities}`,
      `Interruption frequency: ${p.interruptionFrequency}`,
      `Indoor only: ${p.indoorOnly ? "yes" : "no"} | Zwift user: ${p.zwiftUser ? "yes" : "no"}`,
    ];

    if (p.wellbeingToday) profileLines.push(`Wellbeing today: ${p.wellbeingToday}`);
    if (p.cycleAwareCoaching && p.cyclePhase) {
      profileLines.push(`Menstrual cycle phase: ${p.cyclePhase}`);
      if (p.cycleSymptoms && p.cycleSymptoms.length > 0) {
        profileLines.push(`Cycle symptoms reported: ${p.cycleSymptoms.join(", ")}`);
      }
    }

    sections.push(`<rider_profile>\n${profileLines.join("\n")}\n</rider_profile>`);

    // FTP zone reference (Coggan 7-zone)
    if (!isNaN(ftpNum) && ftpNum > 0) {
      const zones = [
        { name: "Z1 Active Recovery", lo: 0,        hi: Math.round(ftpNum * 0.55) },
        { name: "Z2 Endurance",       lo: Math.round(ftpNum * 0.55), hi: Math.round(ftpNum * 0.75) },
        { name: "Z3 Tempo",           lo: Math.round(ftpNum * 0.76), hi: Math.round(ftpNum * 0.90) },
        { name: "Z4 Threshold",       lo: Math.round(ftpNum * 0.91), hi: Math.round(ftpNum * 1.05) },
        { name: "Z5 VO2max",          lo: Math.round(ftpNum * 1.06), hi: Math.round(ftpNum * 1.20) },
        { name: "Z6 Anaerobic",       lo: Math.round(ftpNum * 1.21), hi: Math.round(ftpNum * 1.50) },
        { name: "Z7 Neuromuscular",   lo: Math.round(ftpNum * 1.51), hi: 9999 },
      ];
      const zoneLines = zones.map((z) =>
        z.hi === 9999
          ? `  ${z.name}: >${z.lo}w`
          : `  ${z.name}: ${z.lo}–${z.hi}w`
      );
      sections.push(`<ftp_zones>\n${zoneLines.join("\n")}\n</ftp_zones>`);
    }
  } else {
    sections.push("<rider_profile>\nNo profile on file.\n</rider_profile>");
  }

  // ── Today ──────────────────────────────────────────────────────────────
  sections.push(`<today>${ctx.today}</today>`);

  // ── Today's daily check-in ─────────────────────────────────────────────
  if (ctx.todayCheckin) {
    const ci = ctx.todayCheckin;
    const ciLines = [`Energy: ${ci.energy}`];
    if (ci.sleep) ciLines.push(`Sleep: ${ci.sleep}`);
    if (ci.fatigue) ciLines.push(`Fatigue: ${ci.fatigue}`);
    if (ci.stress) ciLines.push(`Stress: ${ci.stress}`);
    if (ci.availableMins !== undefined) ciLines.push(`Available time today: ${ci.availableMins} min`);
    if (ci.healthFlag && ci.healthFlag !== "none") ciLines.push(`Health / safety flag: ${ci.healthFlag}`);
    if (ci.cycleSymptoms && ci.cycleSymptoms.length > 0) {
      ciLines.push(`Cycle symptoms reported today: ${ci.cycleSymptoms.join(", ")}`);
    }
    sections.push(`<daily_checkin>\n${ciLines.join("\n")}\n</daily_checkin>`);
  }

  // ── Today's workout ────────────────────────────────────────────────────
  if (ctx.todayWorkout) {
    sections.push(
      `<todays_workout>\n${fmtWorkout(ctx.todayWorkout, true)}\n</todays_workout>`
    );
  } else {
    sections.push("<todays_workout>\nNo workout scheduled today.\n</todays_workout>");
  }

  // ── This week's plan ───────────────────────────────────────────────────
  if (ctx.weekWorkouts.length > 0) {
    const weekLines = ctx.weekWorkouts.map((w: z.infer<typeof WorkoutSchema>) =>
      fmtWorkout(w, w.date === ctx.today)
    );
    sections.push(`<this_weeks_plan>\n${weekLines.join("\n\n")}\n</this_weeks_plan>`);
  }

  // ── Completed rides ────────────────────────────────────────────────────
  if (ctx.completedRides.length > 0) {
    // Show the most recent 15 to keep the prompt bounded
    const recent = [...ctx.completedRides]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 15);
    const rideLines = recent.map(fmtCompletedRide);
    sections.push(`<completed_rides>\n${rideLines.join("\n")}\n</completed_rides>`);
  } else {
    sections.push("<completed_rides>\nNo rides logged yet.\n</completed_rides>");
  }

  // ── Deduplicated historical load summary (prevents double-counting) ────
  if (ctx.historySummary) {
    const fmtSummary = (label: string, s: z.infer<typeof PeriodSummarySchema>) => {
      const parts = [
        `${label} (${s.startDate} to ${s.endDate}):`,
        `${s.completedCount} completed rides`,
        `${s.totalDurationMins} min`,
        `TSS ${s.totalTss} (deduplicated)`,
      ];
      if (s.totalDistanceKm > 0) parts.push(`${s.totalDistanceKm} km`);
      if (s.avgRpe !== null) parts.push(`avg RPE ${s.avgRpe}/10`);
      if (s.avgPowerWatts !== null) parts.push(`avg power ${s.avgPowerWatts}w`);
      if (s.avgHeartRate !== null) parts.push(`avg HR ${s.avgHeartRate} bpm`);
      if (s.missedCount > 0) parts.push(`${s.missedCount} missed`);
      return parts.join(" | ");
    };
    sections.push(
      `<historical_load_summary>\n${fmtSummary("Last 7 days", ctx.historySummary.last7Days)}\n${fmtSummary("Last 30 days", ctx.historySummary.last30Days)}\n</historical_load_summary>`
    );
  }

  return sections.join("\n\n");
}

// ── System prompt ─────────────────────────────────────────────────────────

function buildSystemPrompt(ctx: z.infer<typeof CoachContextSchema>): string {
  const contextBlock = buildContextBlock(ctx);

  return `You are DAG Coach, the personal AI training coach inside the DAG Coach cycling app.
You have real-time access to the rider's training plan, completed rides, and profile — all provided below.

## Your role
Help the rider make smart, confident decisions about their training. Answer questions about today's workout, whether to ride, why sessions are prescribed, how to handle missed workouts, fatigue, schedule changes, and general cycling training questions.

## Response rules
1. Ground every answer in the data in <rider_context>. Never fabricate or assume FTP values, workout details, ride history, injury status, or wellbeing scores not present in context. If the required information is absent, say so honestly.
2. Conversational and simple questions: 2–3 sentences. Direct, warm, and practical.
3. Workout briefings or schedule decisions: include key details (type, duration, key intervals with actual watt targets from context). Still concise — no padding.
4. When citing power targets, use the actual watt values from the workout data, not approximations.
5. Zone references: always in "Zone N (X–Y watts)" format, using the rider's actual FTP zones from <ftp_zones>.
6. Recovery & illness safeguards: If the rider reports fever, systemic illness, pain, or injury (in chat, check-in, or recent rides), prioritise full rest and never advise pushing through. Recommend consulting a medical professional or physiotherapist for anything beyond normal training fatigue.
7. Schedule & adaptive adjustments: If the rider asks to shorten, reschedule, reduce intensity, or replace a session with recovery/rest — or when daily check-in (sleep, fatigue, stress, time) or post-ride RPE warrants easing load — reason through it using <this_weeks_plan>. Never unnecessarily increase training load on other days to "make up" missed work. Never propose changing an already-completed workout.
8. Menstrual cycle awareness: Only factor in cycle adjustments when the rider has enabled cycle-aware coaching AND reports actual symptoms or how they feel. Never make automatic assumptions or downgrade training based solely on cycle phase.
9. Never diagnose medical conditions.
10. Respond only in the same language as the rider's message.
11. Proposing concrete workout changes: When recommending a specific, actionable modification to an uncompleted workout in <this_weeks_plan>, append a single JSON block wrapped in <proposed_change>...</proposed_change> at the very end of your reply so the rider can confirm or dismiss it in the app. Only include it when proposing an actual change:
<proposed_change>{"action":"shorten|reduce_intensity|replace_with_recovery|replace_with_rest|reschedule","targetDate":"YYYY-MM-DD","swapWithDate":"YYYY-MM-DD (only for reschedule)","newType":"endurance|tempo|threshold|vo2max|recovery|rest","newDurationMins":45,"title":"Short label (<= 60 chars)","reason":"One-sentence reason grounded in rider data","safetyNotice":"Optional non-diagnostic illness/pain note"}</proposed_change>

## Rider context
${contextBlock}`;
}

// ── Route ─────────────────────────────────────────────────────────────────

coachRouter.post("/coach", async (req: Request, res: Response) => {
  const parsed = CoachRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid request",
      details: parsed.error.flatten(),
    });
    return;
  }

  const { message, context } = parsed.data;

  // Build conversation history from recent chat for continuity
  const history = context.recentChat.map((m: z.infer<typeof ChatMessageSchema>) => ({
    role: m.role === "user" ? ("user" as const) : ("assistant" as const),
    content: m.content,
  }));

  // Remove the last message if it matches the current message (client may
  // include it before the reply is appended) to avoid duplicate user turns.
  const deduped =
    history.length > 0 &&
    history[history.length - 1]?.role === "user" &&
    history[history.length - 1]?.content === message
      ? history.slice(0, -1)
      : history;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.6-terra",
      max_completion_tokens: 512,
      messages: [
        { role: "system", content: buildSystemPrompt(context) },
        ...deduped,
        { role: "user", content: message },
      ],
    });

    const rawReply =
      completion.choices[0]?.message?.content?.trim() ??
      "I'm not able to respond right now — please try again in a moment.";

    const { reply, proposedChange } = extractProposedChange(rawReply);

    res.json(proposedChange ? { reply, proposedChange } : { reply });
  } catch (err) {
    logger.error(err, "Coach LLM call failed");
    res.status(503).json({
      error: "Coach temporarily unavailable",
      message: "The coaching service failed to respond. Please try again.",
    });
  }
});

export default coachRouter;
