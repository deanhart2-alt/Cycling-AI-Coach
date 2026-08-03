/**
 * Zwift Workout (.zwo) generator and cross-platform exporter.
 *
 * ZWO spec:
 *   - Root: <workout_file>
 *   - Children: author, name, description, sportType, tags, workout
 *   - Segment types: Warmup, Cooldown, SteadyState, IntervalsT, FreeRide
 *   - Power values: fraction of FTP (0.001 – ~1.5)
 *   - Duration values: seconds (positive integer)
 */

import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import type { Workout, WorkoutInterval } from '@/context/AppContext';

// ── Helpers ────────────────────────────────────────────────────────────────

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Sanitise workout title to a safe filename stem. */
export function sanitizeFilename(title: string): string {
  return title
    .replace(/[—–]/g, '-')
    .replace(/[^a-zA-Z0-9 \-_]/g, '')
    .replace(/\s+/g, '_')
    .replace(/-{2,}/g, '-')
    .substring(0, 60)
    .replace(/[_-]$/, '');
}

/** Clamp a power fraction to a valid ZWO range. */
function pwr(watts: number, ftp: number): string {
  return Math.max(0.001, Math.min(2.5, watts / ftp)).toFixed(3);
}

/** Convert minutes → whole seconds (minimum 1). */
function toSecs(mins: number): number {
  return Math.max(1, Math.round(mins * 60));
}

// ── XML builder ────────────────────────────────────────────────────────────

function flatIntervals(intervals: WorkoutInterval[], ftp: number): string[] {
  const lines: string[] = [];
  for (const iv of intervals) {
    if (iv.durationMins <= 0) continue;
    const dur = toSecs(iv.durationMins);
    if (iv.isRecovery) {
      // FreeRide: ERG disengages; rider spins at natural recovery pace
      lines.push(`    <FreeRide Duration="${dur}" FlatRoad="0"/>`);
    } else {
      // SteadyState at midpoint of watt range
      const power = pwr((iv.wattsMin + iv.wattsMax) / 2, ftp);
      lines.push(`    <SteadyState Duration="${dur}" Power="${power}"/>`);
    }
  }
  return lines;
}

/**
 * Generate a valid Zwift workout XML string from a DAG Coach workout.
 */
export function generateZwoXml(workout: Workout, ftp: number): string {
  const lines: string[] = [];

  lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  lines.push('<workout_file>');
  lines.push(`  <author>DAG Coach</author>`);
  lines.push(`  <name>${escapeXml(workout.title)}</name>`);
  lines.push(`  <description>${escapeXml(workout.coachNotes)}</description>`);
  lines.push(`  <sportType>bike</sportType>`);
  lines.push(`  <tags/>`);
  lines.push(`  <workout>`);

  // Warm-up ─ ramps from PowerLow→PowerHigh in Zwift
  if (workout.warmup.durationMins > 0) {
    const dur = toSecs(workout.warmup.durationMins);
    const lo  = pwr(workout.warmup.wattsMin, ftp);
    const hi  = pwr(workout.warmup.wattsMax, ftp);
    lines.push(`    <Warmup Duration="${dur}" PowerLow="${lo}" PowerHigh="${hi}"/>`);
  }

  // Main block
  if (workout.type === 'vo2max') {
    // VO2max always follows strict N×(on+off) pattern → IntervalsT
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

  // Cool-down ─ ramps from PowerHigh→PowerLow in Zwift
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

// ── Cross-platform export ──────────────────────────────────────────────────

/**
 * Export a .zwo file on the current platform.
 *  - Web   → browser file download
 *  - Native → expo-file-system + expo-sharing share sheet
 */
export async function exportZwoFile(workout: Workout, ftp: number): Promise<void> {
  const filename = sanitizeFilename(workout.title) + '.zwo';
  const content  = generateZwoXml(workout, ftp);

  if (Platform.OS === 'web') {
    // Browser download via temporary anchor element
    const g = globalThis as Record<string, any>;
    const blob = new g['Blob']([content], { type: 'application/xml; charset=utf-8' });
    const url  = g['URL'].createObjectURL(blob);
    const a    = g['document'].createElement('a');
    a.href     = url;
    a.download = filename;
    g['document'].body.appendChild(a);
    a.click();
    g['document'].body.removeChild(a);
    g['URL'].revokeObjectURL(url);
    return;
  }

  // Native: write to app cache dir, then open OS share sheet
  const path = (FileSystem.cacheDirectory ?? '') + filename;
  await FileSystem.writeAsStringAsync(path, content, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(path, {
      mimeType:    'application/xml',
      dialogTitle: 'Export to Zwift',
      UTI:         'public.xml',          // iOS UTI for generic XML
    });
  }
}
