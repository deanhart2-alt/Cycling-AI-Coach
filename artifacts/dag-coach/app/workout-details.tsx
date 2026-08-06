import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, ActivityIndicator, Platform,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp, WorkoutInterval } from '@/context/AppContext';
import colors from '@/constants/colors';
import { exportZwoFile } from '@/utils/zwoExport';
import { D } from '@/constants/design';
import { zoneForPower } from '@/constants/ftpZones';

function formatDuration(mins: number): string {
  if (mins === 0) return '–';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

/** Return the zone colour for an interval using the canonical Coggan zone engine. */
function intervalColor(isRecovery: boolean, wattsMax: number, ftp: number): string {
  if (isRecovery) return colors.zones.recovery;
  const zone = zoneForPower(wattsMax, ftp);
  if (zone.number <= 1) return colors.zones.recovery;
  if (zone.number === 2) return colors.zones.endurance;
  if (zone.number === 3) return colors.zones.tempo;
  if (zone.number === 4) return colors.zones.threshold;
  return colors.zones.vo2max; // Z5, Z6, Z7
}

/** Return the zone label (e.g. "Z4") for an interval using the canonical zone engine. */
function zoneName(isRecovery: boolean, wattsMax: number, ftp: number): string {
  if (isRecovery) return 'Recovery';
  const zone = zoneForPower(wattsMax, ftp);
  return `Z${zone.number}`;
}

export default function WorkoutDetailsScreen() {
  const c = useColors();
  const { date } = useLocalSearchParams<{ date: string }>();
  const { getWorkoutForDate, profile } = useApp();

  const dateStr = date ?? new Date().toISOString().split('T')[0];
  const workout = getWorkoutForDate(dateStr);
  const ftp     = parseInt(profile?.ftp ?? '200');

  const [exporting, setExporting] = useState(false);
  const [exported,  setExported]  = useState(false);

  const s = makeStyles(c);

  if (!workout) {
    return (
      <View style={s.empty}>
        <Feather name="calendar" size={40} color={c.mutedForeground} />
        <Text style={s.emptyTitle}>Nothing here</Text>
        <Text style={s.emptySub}>No workout found for this day.</Text>
      </View>
    );
  }

  if (workout.type === 'rest') {
    return (
      <View style={s.empty}>
        <Feather name="moon" size={40} color={c.mutedForeground} />
        <Text style={s.emptyTitle}>Rest Day</Text>
        <Text style={s.emptySub}>Nothing to do here — it's a rest day. Step away from the app and enjoy it.</Text>
      </View>
    );
  }

  const allIntervals: ({ kind: 'warmup' | 'main' | 'cooldown'; interval: WorkoutInterval })[] = [
    { kind: 'warmup' as const,   interval: workout.warmup },
    ...workout.intervals.map(i => ({ kind: 'main' as const, interval: i })),
    { kind: 'cooldown' as const, interval: workout.cooldown },
  ].filter(i => i.interval.durationMins > 0);

  async function handleExport() {
    setExporting(true);
    setExported(false);
    try {
      await exportZwoFile(workout!, ftp);
      setExported(true);
      setTimeout(() => setExported(false), 4000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      Alert.alert('Export failed', msg);
    } finally {
      setExporting(false);
    }
  }

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* Summary stats */}
      <View style={s.summaryCard}>
        <SummaryItem label="Duration" value={formatDuration(workout.durationMins)} colors={c} />
        <View style={s.summaryDivider} />
        <SummaryItem label="Est. Load" value={String(workout.tss)} colors={c} />
        <View style={s.summaryDivider} />
        <SummaryItem label="Intensity" value={workout.estimatedIF.toFixed(2)} colors={c} />
      </View>

      {/* Export to Zwift */}
      <TouchableOpacity
        style={[s.exportBtn, exported && s.exportBtnSuccess, exporting && s.exportBtnLoading]}
        onPress={handleExport}
        disabled={exporting}
        activeOpacity={0.8}
      >
        {exporting ? (
          <ActivityIndicator size="small" color={c.primaryForeground} />
        ) : (
          <Feather
            name={exported ? 'check-circle' : 'download'}
            size={16}
            color={exported ? c.success : c.primaryForeground}
          />
        )}
        <Text style={[s.exportBtnText, exported && { color: c.success }]}>
          {exporting ? 'Exporting…' : exported
            ? Platform.OS === 'web' ? 'Downloaded!' : 'File shared!'
            : 'Export to Zwift (.zwo)'}
        </Text>
      </TouchableOpacity>

      {/* Zone legend */}
      <View style={s.legend}>
        {[
          { label: 'Z1 Recovery', key: 'recovery' },
          { label: 'Z2 Endurance', key: 'endurance' },
          { label: 'Z3 Tempo', key: 'tempo' },
          { label: 'Z4 Threshold', key: 'threshold' },
          { label: 'Z5 VO2max', key: 'vo2max' },
        ].map(z => (
          <View key={z.key} style={s.legendItem}>
            <View style={[s.legendDot, { backgroundColor: (colors.zones as any)[z.key] }]} />
            <Text style={s.legendText}>{z.label}</Text>
          </View>
        ))}
      </View>

      {/* Intervals */}
      <Text style={s.sectionTitle}>YOUR SESSION</Text>

      {allIntervals.map((item, idx) => {
        const { interval, kind } = item;
        const iColor  = intervalColor(interval.isRecovery, interval.wattsMax, ftp);
        const zName   = zoneName(interval.isRecovery, interval.wattsMax, ftp);
        const isWarmCool = kind === 'warmup' || kind === 'cooldown';

        return (
          <View key={idx} style={s.intervalCard}>
            {/* Left color bar */}
            <View style={[s.intervalBar, { backgroundColor: iColor }]} />

            <View style={s.intervalContent}>
              <View style={s.intervalHeader}>
                <View style={s.intervalTitleRow}>
                  <Text style={s.intervalLabel}>{interval.label}</Text>
                  {isWarmCool && (
                    <View style={[s.kindBadge, { backgroundColor: c.secondary }]}>
                      <Text style={s.kindBadgeText}>{kind === 'warmup' ? 'WARM UP' : 'COOL DOWN'}</Text>
                    </View>
                  )}
                  {interval.isRecovery && (
                    <View style={[s.kindBadge, { backgroundColor: iColor + '22' }]}>
                      <Text style={[s.kindBadgeText, { color: iColor }]}>RECOVERY</Text>
                    </View>
                  )}
                </View>
                <View style={[s.zoneBadge, { backgroundColor: iColor + '22' }]}>
                  <Text style={[s.zoneBadgeText, { color: iColor }]}>{zName}</Text>
                </View>
              </View>

              <Text style={s.intervalDescription}>{interval.description}</Text>

              <View style={s.intervalStats}>
                <IntervalStat icon="clock"    label="Duration"     value={formatDuration(interval.durationMins)} colors={c} />
                {interval.wattsMin > 0 && (
                  <IntervalStat icon="zap"    label="Target Watts" value={`${interval.wattsMin}–${interval.wattsMax}w`} colors={c} />
                )}
                <IntervalStat icon="rotate-cw" label="Cadence"    value={`${interval.cadenceMin}–${interval.cadenceMax}`} colors={c} />
              </View>
            </View>
          </View>
        );
      })}

      {/* Nutrition notes */}
      <Text style={s.sectionTitle}>FUEL</Text>
      <View style={s.nutritionCard}>
        <Feather name="zap" size={16} color={c.accent} style={{ marginTop: 1 }} />
        <Text style={s.nutritionText}>{workout.nutritionNotes}</Text>
      </View>

      {/* Recovery advice */}
      <Text style={s.sectionTitle}>RECOVERY</Text>
      <View style={s.nutritionCard}>
        <Feather name="heart" size={16} color={c.primary} style={{ marginTop: 1 }} />
        <Text style={s.nutritionText}>{workout.recoveryAdvice}</Text>
      </View>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

function SummaryItem({ label, value, colors: c }: { label: string; value: string; colors: any }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: D.statRowPad }}>
      <Text style={{ fontSize: 20, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold' }}>{value}</Text>
      <Text style={{ fontSize: 11, color: c.mutedForeground, marginTop: 3, fontFamily: 'Inter_500Medium' }}>{label}</Text>
    </View>
  );
}

function IntervalStat({ icon, label, value, colors: c }: { icon: string; label: string; value: string; colors: any }) {
  return (
    <View style={{ alignItems: 'flex-start' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Feather name={icon as any} size={12} color={c.mutedForeground} />
        <Text style={{ fontSize: 11, color: c.mutedForeground, fontFamily: 'Inter_400Regular' }}>{label}</Text>
      </View>
      <Text style={{ fontSize: 14, fontWeight: '600' as const, color: c.foreground, fontFamily: 'Inter_600SemiBold', marginTop: 2 }}>{value}</Text>
    </View>
  );
}

function makeStyles(c: any) {
  return StyleSheet.create({
    root:    { flex: 1, backgroundColor: c.background },
    content: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 },
    empty: {
      flex: 1, backgroundColor: c.background,
      alignItems: 'center', justifyContent: 'center',
      paddingHorizontal: 32, gap: 12,
    },
    emptyTitle: { fontSize: 20, fontWeight: '600' as const, color: c.foreground, fontFamily: 'Inter_600SemiBold' },
    emptySub:   { fontSize: 14, color: c.mutedForeground, textAlign: 'center' as const, fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine },

    summaryCard: {
      flexDirection: 'row', backgroundColor: c.card, borderRadius: D.radius.lg,
      borderWidth: 1, borderColor: c.border, marginBottom: 14,
    },
    summaryDivider: { width: 1, backgroundColor: c.border },

    // Export button — radius unified to D.radius.md (14)
    exportBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      backgroundColor: c.primary, borderRadius: D.radius.md, paddingVertical: 14, paddingHorizontal: 20,
      marginBottom: 20,
    },
    exportBtnSuccess: { backgroundColor: c.card, borderWidth: 1, borderColor: c.success + '66' },
    exportBtnLoading: { opacity: 0.7 },
    exportBtnText: {
      fontSize: 14, fontWeight: '600' as const, color: c.primaryForeground,
      fontFamily: 'Inter_600SemiBold',
    },

    // Legend — wrapping chip row
    legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
    legendItem: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      backgroundColor: c.secondary, borderRadius: D.radius.xs,
      paddingHorizontal: 8, paddingVertical: 4,
    },
    legendDot:  { width: 8, height: 8, borderRadius: 4 },
    legendText: { fontSize: 11, color: c.mutedForeground, fontFamily: 'Inter_400Regular' },

    sectionTitle: {
      ...D.sectionLabel,
      color: c.mutedForeground,
    },

    intervalCard: {
      flexDirection: 'row', backgroundColor: c.card, borderRadius: D.radius.lg,
      borderWidth: 1, borderColor: c.border, marginBottom: 10, overflow: 'hidden',
    },
    intervalBar:     { width: 5 },
    intervalContent: { flex: 1, padding: 16 },
    intervalHeader: {
      flexDirection: 'row', justifyContent: 'space-between',
      alignItems: 'flex-start', marginBottom: 6,
    },
    intervalTitleRow: {
      flex: 1, flexDirection: 'row', alignItems: 'center',
      flexWrap: 'wrap', gap: 6, marginRight: 8,
    },
    intervalLabel:   { fontSize: 15, fontWeight: '600' as const, color: c.foreground, fontFamily: 'Inter_600SemiBold' },
    kindBadge:       { paddingHorizontal: 6, paddingVertical: 2, borderRadius: D.radius.xs },
    kindBadgeText:   { fontSize: 10, fontWeight: '600' as const, color: c.mutedForeground, letterSpacing: 0.5, fontFamily: 'Inter_600SemiBold' },
    zoneBadge:       { paddingHorizontal: 8, paddingVertical: 3, borderRadius: D.radius.xs },
    zoneBadgeText:   { fontSize: 11, fontWeight: '600' as const, fontFamily: 'Inter_600SemiBold' },
    intervalDescription: { fontSize: 13, color: c.mutedForeground, fontFamily: 'Inter_400Regular', marginBottom: 12, lineHeight: D.bodyLine },
    intervalStats:   { flexDirection: 'row', gap: 20 },

    nutritionCard: {
      flexDirection: 'row', gap: 12, backgroundColor: c.card,
      borderRadius: D.radius.md, padding: D.cardPad, borderWidth: 1, borderColor: c.border,
      marginBottom: 16,
    },
    nutritionText: { flex: 1, fontSize: 13, color: c.foreground, fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine },
  });
}
