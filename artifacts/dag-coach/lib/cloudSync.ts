/**
 * Cloud persistence adapter for permanent Supabase storage.
 *
 * Pure row-mapping helpers + safe offline-first sync scaffolding.
 * Dormant until Supabase authentication is restored and tables from
 * `supabase/migrations/001_training_history.sql` are applied.
 * Never alters local AsyncStorage data on network failure.
 */

import type { EnrichedRideRecord } from '../utils/trainingCalendar';
import type { WorkoutType } from '../utils/adaptiveEngine';

export interface CloudCompletedRideRow {
  id: string;
  user_id: string;
  workout_id: string;
  ride_date: string;
  title: string | null;
  workout_type: string | null;
  duration_mins: number | null;
  distance_km: number | null;
  avg_power_watts: number | null;
  avg_heart_rate: number | null;
  tss: number | null;
  rpe: number | null;
  structured_feeling: string | null;
  feeling: string;
  notes: string;
  source: 'planned' | 'manual';
  updated_at: string;
}

/** Convert a local CompletedRide into a Supabase `completed_rides` row */
export function toCloudRideRow(
  userId: string,
  ride: EnrichedRideRecord,
): CloudCompletedRideRow {
  return {
    id: ride.id ?? `${ride.workoutId}-${ride.date}`,
    user_id: userId,
    workout_id: ride.workoutId,
    ride_date: ride.date,
    title: ride.title ?? null,
    workout_type: ride.type ?? null,
    duration_mins: ride.durationMins ?? null,
    distance_km: ride.distanceKm ?? null,
    avg_power_watts: ride.avgPowerWatts ?? null,
    avg_heart_rate: ride.avgHeartRate ?? null,
    tss: ride.tss ?? null,
    rpe: ride.rpe ?? null,
    structured_feeling: ride.structuredFeeling ?? null,
    feeling: ride.feeling ?? '',
    notes: ride.notes ?? '',
    source: ride.source ?? 'planned',
    updated_at: new Date(ride.updatedAt ?? Date.now()).toISOString(),
  };
}

/** Convert a Supabase `completed_rides` row back into a local CompletedRide */
export function fromCloudRideRow(row: CloudCompletedRideRow): EnrichedRideRecord {
  return {
    id: row.id,
    workoutId: row.workout_id,
    date: row.ride_date,
    title: row.title ?? undefined,
    type: (row.workout_type as WorkoutType | null) ?? undefined,
    durationMins: row.duration_mins ?? undefined,
    distanceKm: row.distance_km !== null ? Number(row.distance_km) : undefined,
    avgPowerWatts: row.avg_power_watts ?? undefined,
    avgHeartRate: row.avg_heart_rate ?? undefined,
    tss: row.tss ?? undefined,
    rpe: row.rpe ?? undefined,
    structuredFeeling: row.structured_feeling ?? undefined,
    feeling: row.feeling,
    notes: row.notes,
    source: row.source,
    updatedAt: Date.parse(row.updated_at) || Date.now(),
  };
}

/**
 * Merges local and cloud ride lists without losing local-only rides or
 * creating duplicates (newest `updatedAt` wins per unique ride ID).
 */
export function mergeRideHistories(
  localRides: EnrichedRideRecord[],
  cloudRides: EnrichedRideRecord[],
): EnrichedRideRecord[] {
  const byKey = new Map<string, EnrichedRideRecord>();

  const put = (r: EnrichedRideRecord) => {
    const key = r.id ?? `${r.workoutId}::${r.date}`;
    const existing = byKey.get(key);
    if (!existing || (r.updatedAt ?? 0) >= (existing.updatedAt ?? 0)) {
      byKey.set(key, r);
    }
  };

  for (const r of cloudRides) put(r);
  for (const r of localRides) put(r);

  return Array.from(byKey.values()).sort((a, b) => a.date.localeCompare(b.date));
}
