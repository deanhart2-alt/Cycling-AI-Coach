import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import colors from '@/constants/colors';
import { D } from '@/constants/design';

function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

function typeColor(type: string): string {
  return (colors.zones as Record<string, string>)[type] ?? colors.zones.rest;
}

function typeLabel(type: string): string {
  const map: Record<string, string> = {
    endurance: 'ENDURANCE', tempo: 'TEMPO', threshold: 'THRESHOLD',
    vo2max: 'VO2MAX', recovery: 'RECOVERY', rest: 'REST',
  };
  return map[type] ?? type.toUpperCase();
}

export default function TodaysRideScreen() {
  const c = useColors();
  const router = useRouter();
  const { getWorkoutForDate, isRideCompleted } = useApp();

  const todayStr = new Date().toISOString().split('T')[0];
  const workout = getWorkoutForDate(todayStr);
  const done = workout ? isRideCompleted(workout.id) : false;

  const s = makeStyles(c);

  if (!workout) {
    return (
      <View style={s.empty}>
        <Feather name="moon" size={40} color={c.mutedForeground} />
        <Text style={s.emptyTitle}>No ride today</Text>
        <Text style={s.emptySub}>Enjoy the rest — your body is adapting.</Text>
      </View>
    );
  }

  if (workout.type === 'rest') {
    return (
      <View style={s.empty}>
        <Feather name="moon" size={40} color={c.mutedForeground} />
        <Text style={s.emptyTitle}>Rest Day</Text>
        <Text style={s.emptySub}>{workout.coachNotes}</Text>
      </View>
    );
  }

  const zoneC = typeColor(workout.type);

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* Type + title */}
      <View style={[s.typeBadge, { backgroundColor: zoneC + '22' }]}>
        <Text style={[s.typeBadgeText, { color: zoneC }]}>{typeLabel(workout.type)}</Text>
      </View>
      <Text style={s.title}>{workout.title}</Text>

      {done && (
        <View style={s.doneBanner}>
          <Feather name="check-circle" size={18} color={c.success} />
          <Text style={s.doneBannerText}>Ride completed</Text>
        </View>
      )}

      {/* Stats */}
      <View style={s.statsCard}>
        <StatItem label="Duration" value={formatDuration(workout.durationMins)} colors={c} />
        <View style={s.statDivider} />
        <StatItem label="Load" value={String(workout.tss)} colors={c} />
        <View style={s.statDivider} />
        <StatItem label="Intensity" value={workout.estimatedIF.toFixed(2)} colors={c} />
        <View style={s.statDivider} />
        <StatItem label="Effort" value={`${Math.round(workout.estimatedIF * 100)}%`} colors={c} />
      </View>

      {/* Session Objective — neutral icon colour, foreground label */}
      <View style={s.notesCard}>
        <View style={s.notesHeader}>
          <Feather name="target" size={16} color={c.primary} />
          <Text style={s.notesLabel}>What this session trains</Text>
        </View>
        <Text style={s.notesText}>{workout.coachingObjective}</Text>
      </View>

      {/* Why today */}
      <View style={s.notesCard}>
        <View style={s.notesHeader}>
          <Feather name="message-square" size={16} color={c.primary} />
          <Text style={s.notesLabel}>Why today?</Text>
        </View>
        <Text style={s.notesText}>{workout.coachNotes}</Text>
      </View>

      {/* Nutrition */}
      <View style={s.notesCard}>
        <View style={s.notesHeader}>
          <Feather name="zap" size={16} color={c.accent} />
          <Text style={s.notesLabel}>Fuel</Text>
        </View>
        <Text style={s.notesText}>{workout.nutritionNotes}</Text>
      </View>

      {/* Actions */}
      <TouchableOpacity
        style={s.detailsBtn}
        onPress={() => router.push(`/workout-details?date=${todayStr}`)}
        activeOpacity={0.8}
      >
        <Feather name="list" size={18} color={c.foreground} />
        <Text style={s.detailsBtnText}>View Full Workout</Text>
        <Feather name="chevron-right" size={18} color={c.mutedForeground} />
      </TouchableOpacity>

      {!done ? (
        <TouchableOpacity
          style={s.completeBtn}
          onPress={() => router.push(`/complete-ride?date=${todayStr}`)}
          activeOpacity={0.85}
        >
          <Feather name="check" size={20} color="#FFFFFF" />
          <Text style={s.completeBtnText}>Complete Ride</Text>
        </TouchableOpacity>
      ) : (
        <View style={s.completedStub}>
          <Feather name="check-circle" size={20} color={c.success} />
          <Text style={s.completedStubText}>Ride logged</Text>
        </View>
      )}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

function StatItem({ label, value, colors: c }: { label: string; value: string; colors: any }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: D.statRowPad }}>
      <Text style={{ fontSize: 22, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold' }}>{value}</Text>
      <Text style={{ fontSize: 11, color: c.mutedForeground, marginTop: 3, fontFamily: 'Inter_500Medium' }}>{label}</Text>
    </View>
  );
}

function makeStyles(c: any) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: c.background },
    content: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 40 },
    empty: { flex: 1, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 12 },
    emptyTitle: { fontSize: 20, fontWeight: '600' as const, color: c.foreground, fontFamily: 'Inter_600SemiBold' },
    emptySub: { fontSize: 14, color: c.mutedForeground, textAlign: 'center' as const, fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine },
    typeBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: D.radius.xs, alignSelf: 'flex-start', marginBottom: 10 },
    typeBadgeText: { fontSize: 11, fontWeight: '600' as const, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.5 },
    title: { fontSize: 26, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold', marginBottom: 16 },
    doneBanner: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: c.success + '18', borderRadius: D.radius.md,
      padding: 12, marginBottom: 16,
    },
    doneBannerText: { fontSize: 14, color: c.success, fontFamily: 'Inter_500Medium', fontWeight: '500' as const },
    statsCard: {
      flexDirection: 'row', backgroundColor: c.card,
      borderRadius: D.radius.lg, borderWidth: 1, borderColor: c.border, marginBottom: 16,
    },
    statDivider: { width: 1, backgroundColor: c.border },
    notesCard: {
      backgroundColor: c.card, borderRadius: D.radius.lg, padding: 20,
      borderWidth: 1, borderColor: c.border, marginBottom: 12,
    },
    notesHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
    notesLabel: { fontSize: 13, fontWeight: '600' as const, color: c.foreground, fontFamily: 'Inter_600SemiBold' },
    notesText: { fontSize: 14, color: c.foreground, lineHeight: D.bodyLine, fontFamily: 'Inter_400Regular' },
    detailsBtn: {
      flexDirection: 'row', alignItems: 'center', backgroundColor: c.card,
      borderRadius: D.radius.lg, padding: D.cardPad, gap: 12, borderWidth: 1, borderColor: c.border, marginBottom: 12,
    },
    detailsBtnText: { flex: 1, fontSize: 15, color: c.foreground, fontFamily: 'Inter_500Medium', fontWeight: '500' as const },
    completeBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      backgroundColor: c.primary, borderRadius: D.radius.xl, paddingVertical: 20, gap: 10, marginTop: 4,
    },
    completeBtnText: { fontSize: 16, fontWeight: '600' as const, color: '#FFFFFF', fontFamily: 'Inter_600SemiBold' },
    completedStub: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: 8, paddingVertical: 16, borderRadius: D.radius.lg,
      borderWidth: 1, borderColor: c.success + '44', backgroundColor: c.success + '11', marginTop: 4,
    },
    completedStubText: { fontSize: 15, color: c.success, fontFamily: 'Inter_500Medium', fontWeight: '500' as const },
  });
}
