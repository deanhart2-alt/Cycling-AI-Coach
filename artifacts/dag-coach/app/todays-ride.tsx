import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { T } from '@/constants/theme';

function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

function typeColor(zones: Record<string, string>, type: string): string {
  return zones[type] ?? zones.rest;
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
  const workout  = getWorkoutForDate(todayStr);
  const done     = workout ? isRideCompleted(workout.id) : false;
  const zones    = c.zones as Record<string, string>;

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

  const zoneC = typeColor(zones, workout.type);

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* Zone type badge — outlined, no rgba-over-black tint */}
      <View style={[s.typeBadge, { borderColor: zoneC }]}>
        <Text style={[s.typeBadgeText, { color: zoneC }]}>{typeLabel(workout.type)}</Text>
      </View>

      <Text style={s.title}>{workout.title}</Text>

      {done && (
        <View style={s.doneBanner}>
          <Feather name="check-circle" size={18} color={T.colors.orange} />
          <Text style={s.doneBannerText}>Ride completed</Text>
        </View>
      )}

      {/* Stats row */}
      <View style={s.statsCard}>
        <StatItem label="Duration"  value={formatDuration(workout.durationMins)} colors={c} />
        <View style={s.statDivider} />
        <StatItem label="Load"      value={String(workout.tss)} colors={c} />
        <View style={s.statDivider} />
        <StatItem label="Intensity" value={(workout.estimatedIF ?? 0).toFixed(2)} colors={c} />
        <View style={s.statDivider} />
        <StatItem label="Effort"    value={`${Math.round((workout.estimatedIF ?? 0) * 100)}%`} colors={c} />
      </View>

      {/* Session objective */}
      <View style={s.notesCard}>
        <View style={s.notesHeader}>
          <Feather name="target" size={16} color={T.colors.orange} />
          <Text style={s.notesLabel}>What this session trains</Text>
        </View>
        <Text style={s.notesText}>{workout.coachingObjective}</Text>
      </View>

      {/* Why today */}
      <View style={s.notesCard}>
        <View style={s.notesHeader}>
          <Feather name="message-square" size={16} color={T.colors.orange} />
          <Text style={s.notesLabel}>Why today?</Text>
        </View>
        <Text style={s.notesText}>{workout.coachNotes}</Text>
      </View>

      {/* Nutrition */}
      <View style={s.notesCard}>
        <View style={s.notesHeader}>
          <Feather name="zap" size={16} color={T.colors.orange} />
          <Text style={s.notesLabel}>Fuel</Text>
        </View>
        <Text style={s.notesText}>{workout.nutritionNotes}</Text>
      </View>

      {/* Secondary action */}
      <TouchableOpacity
        style={s.detailsBtn}
        onPress={() => router.push(`/workout-details?date=${todayStr}`)}
        activeOpacity={0.8}
      >
        <Feather name="list" size={18} color={c.mutedForeground} />
        <Text style={s.detailsBtnText}>View Full Workout</Text>
        <Feather name="chevron-right" size={18} color={c.mutedForeground} />
      </TouchableOpacity>

      {/* Primary CTA */}
      {!done ? (
        <TouchableOpacity
          style={s.completeBtn}
          onPress={() => router.push(`/complete-ride?date=${todayStr}`)}
          activeOpacity={0.85}
        >
          <Feather name="check" size={20} color={T.colors.white} />
          <Text style={s.completeBtnText}>Complete Ride</Text>
        </TouchableOpacity>
      ) : (
        <View style={s.completedStub}>
          <Feather name="check-circle" size={20} color={T.colors.orange} />
          <Text style={s.completedStubText}>Ride logged</Text>
        </View>
      )}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

function StatItem({ label, value, colors: c }: { label: string; value: string; colors: any }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: T.space.md }}>
      <Text style={{ fontSize: 22, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold' }}>
        {value}
      </Text>
      <Text style={{ fontSize: 11, color: c.mutedForeground, marginTop: 3, fontFamily: 'Inter_500Medium' }}>
        {label}
      </Text>
    </View>
  );
}

function makeStyles(c: any) {
  return StyleSheet.create({
    root:    { flex: 1, backgroundColor: c.background },
    content: { paddingHorizontal: T.space.lg, paddingTop: T.space.xl, paddingBottom: T.space.xxl },

    empty: {
      flex: 1, backgroundColor: c.background,
      alignItems: 'center', justifyContent: 'center',
      paddingHorizontal: T.space.xl, gap: T.space.sm,
    },
    emptyTitle: { fontSize: 20, fontWeight: '600' as const, color: c.foreground, fontFamily: 'Inter_600SemiBold' },
    emptySub:   {
      fontSize: 14, color: c.mutedForeground, textAlign: 'center' as const,
      fontFamily: 'Inter_400Regular', lineHeight: 20,
    },

    // Zone type badge — outlined with zone colour, surface background (no rgba tint over black)
    typeBadge: {
      paddingHorizontal: T.space.sm, paddingVertical: T.space.xs,
      borderRadius: T.radius.xs, borderWidth: 1,
      backgroundColor: T.colors.surface,
      alignSelf: 'flex-start', marginBottom: T.space.sm,
    },
    typeBadgeText: {
      ...T.type.section,
    },

    title: {
      ...T.type.hero,
      fontSize: 26, lineHeight: 32,
      marginBottom: T.space.md,
    },

    // Completed ride banner — card surface + orange border (no rgba-over-black)
    doneBanner: {
      flexDirection: 'row', alignItems: 'center', gap: T.space.sm,
      backgroundColor: c.card, borderRadius: T.radius.sm,
      borderWidth: 1, borderColor: T.colors.orange,
      padding: T.space.sm + 4, marginBottom: T.space.md,
    },
    doneBannerText: { fontSize: 14, color: T.colors.orange, fontFamily: 'Inter_500Medium', fontWeight: '500' as const },

    statsCard: {
      flexDirection: 'row', backgroundColor: c.card,
      borderRadius: T.radius.md, borderWidth: 1, borderColor: c.border,
      marginBottom: T.space.md,
    },
    statDivider: { width: 1, backgroundColor: c.border },

    notesCard: {
      backgroundColor: c.card, borderRadius: T.radius.md,
      padding: T.space.md + 4,
      borderWidth: 1, borderColor: c.border, marginBottom: T.space.sm,
    },
    notesHeader: { flexDirection: 'row', alignItems: 'center', gap: T.space.sm, marginBottom: T.space.sm },
    notesLabel:  { fontSize: 13, fontWeight: '600' as const, color: c.foreground, fontFamily: 'Inter_600SemiBold' },
    notesText:   { fontSize: 14, color: c.foreground, lineHeight: 20, fontFamily: 'Inter_400Regular' },

    // Secondary nav row
    detailsBtn: {
      flexDirection: 'row', alignItems: 'center', backgroundColor: c.card,
      borderRadius: T.radius.md, padding: T.space.md, gap: T.space.sm,
      borderWidth: 1, borderColor: c.border, marginBottom: T.space.sm,
    },
    detailsBtnText: {
      flex: 1, fontSize: 15, color: c.foreground,
      fontFamily: 'Inter_500Medium', fontWeight: '500' as const,
    },

    // Primary CTA — matches PrimaryButton spec (T.radius.xl, height 60, pink glow)
    completeBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      backgroundColor: c.primary, borderRadius: T.radius.xl,
      height: 60, gap: T.space.sm, marginTop: T.space.xs,
      shadowColor: c.primary, shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.35, shadowRadius: 16, elevation: 8,
    },
    completeBtnText: {
      fontSize: 16, fontWeight: '600' as const,
      color: T.colors.white, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.2,
    },

    // Logged state — card surface + orange border (no rgba-over-black tint)
    completedStub: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
      gap: T.space.sm, height: 60, borderRadius: T.radius.xl,
      borderWidth: 1, borderColor: T.colors.orange,
      backgroundColor: c.card, marginTop: T.space.xs,
    },
    completedStubText: {
      fontSize: 15, color: T.colors.orange,
      fontFamily: 'Inter_500Medium', fontWeight: '500' as const,
    },
  });
}
