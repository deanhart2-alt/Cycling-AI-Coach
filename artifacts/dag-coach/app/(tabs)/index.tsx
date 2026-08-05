import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import colors from '@/constants/colors';
import { D } from '@/constants/design';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatDuration(mins: number): string {
  if (mins === 0) return '–';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}min`;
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

// ── Coach check-in ────────────────────────────────────────────────────────

const CHECKIN_OPTIONS = [
  { key: 'great',          label: 'Ready to push',  color: '#30D158' },
  { key: 'good',           label: 'Feeling good',   color: '#FF5A00' },
  { key: 'tired',          label: 'A bit tired',    color: '#FF6B35' },
  { key: 'not_feeling_it', label: 'Not feeling it', color: '#FF453A' },
] as const;

type CheckinKey = typeof CHECKIN_OPTIONS[number]['key'];

function checkinCoachResponse(feeling: CheckinKey, workoutType: string): string {
  const isHard = workoutType === 'threshold' || workoutType === 'vo2max' || workoutType === 'tempo';
  const typeName = workoutType === 'vo2max' ? 'VO2max' : workoutType;

  switch (feeling) {
    case 'great':
      if (isHard)
        return `High energy — perfect timing. Go into today's ${typeName} session focused and trust what you've built.`;
      if (workoutType === 'endurance')
        return `Good energy. Stay in Zone 2 and let the aerobic work do its job — the adaptation happens at this pace, not the one that feels harder.`;
      return `Feeling great is a gift. Enjoy today's session.`;

    case 'good':
      return `That's a solid place to train from. Stick to today's session and trust the work — fitness is built in days exactly like this one.`;

    case 'tired':
      if (isHard)
        return `Noted. Take today's target down 5–10% and ride within yourself. A backed-off session you can execute well is worth more than grinding through at full tilt.`;
      return `Noted. Today's session is lower intensity by design — keep it fully comfortable. You'll come out the other side fresher for it.`;

    case 'not_feeling_it':
      if (workoutType === 'rest')
        return `Rest days are made for exactly this feeling. Nothing to do — your body is doing the work right now.`;
      return `Understood. Either swap to a gentle 20-minute spin, or give yourself the day off completely. One skipped session costs nothing. Your consistency over weeks is what counts.`;
  }
}

// ── Screen ────────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, getWorkoutForDate, isRideCompleted } = useApp();

  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const todayWorkout   = getWorkoutForDate(todayStr);
  const nextWorkout    = getWorkoutForDate(tomorrowStr);
  const todayDone      = todayWorkout ? isRideCompleted(todayWorkout.id) : false;
  const name           = profile?.name?.split(' ')[0] ?? 'Rider';

  // ── Daily check-in (AsyncStorage keyed by date) ─────────────────────────
  const [checkin, setCheckin]             = useState<CheckinKey | null>(null);
  const [checkinLoaded, setCheckinLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(`checkin-${todayStr}`).then(v => {
      setCheckin((v as CheckinKey | null) ?? null);
      setCheckinLoaded(true);
    });
  }, [todayStr]);

  async function handleCheckin(key: CheckinKey) {
    setCheckin(key);
    await AsyncStorage.setItem(`checkin-${todayStr}`, key);
  }

  async function clearCheckin() {
    setCheckin(null);
    await AsyncStorage.removeItem(`checkin-${todayStr}`);
  }

  const s = makeStyles(c, insets);
  const workoutType = todayWorkout?.type ?? 'rest';

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>{greeting()}</Text>
          <Text style={s.name}>{name}</Text>
        </View>
        {profile && (
          <View style={s.ftpBadge}>
            <Text style={s.ftpLabel}>BASE</Text>
            <Text style={s.ftpValue}>{profile.ftp}w</Text>
          </View>
        )}
      </View>

      {/* Coach Check-In */}
      {profile && checkinLoaded && (
        <>
          <Text style={s.sectionTitle}>COACH CHECK-IN</Text>
          <View style={s.checkinCard}>
            {checkin ? (
              // Completed state
              <View>
                <View style={s.checkinDoneRow}>
                  <View style={[s.checkinDot, { backgroundColor: CHECKIN_OPTIONS.find(o => o.key === checkin)?.color ?? c.success }]} />
                  <Text style={s.checkinDoneLabel}>
                    {CHECKIN_OPTIONS.find(o => o.key === checkin)?.label ?? checkin}
                  </Text>
                  <TouchableOpacity onPress={clearCheckin} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Feather name="refresh-cw" size={13} color={c.mutedForeground} />
                  </TouchableOpacity>
                </View>
                <Text style={s.checkinCoachNote}>
                  {checkinCoachResponse(checkin, workoutType)}
                </Text>
              </View>
            ) : (
              // Prompt state
              <View>
                <Text style={s.checkinPrompt}>How are you feeling before today's session?</Text>
                <View style={s.checkinOptions}>
                  {CHECKIN_OPTIONS.map(opt => (
                    <TouchableOpacity
                      key={opt.key}
                      style={s.checkinOption}
                      onPress={() => handleCheckin(opt.key)}
                      activeOpacity={0.7}
                    >
                      <View style={[s.checkinOptionDot, { backgroundColor: opt.color }]} />
                      <Text style={s.checkinOptionLabel}>{opt.label}</Text>
                      <Feather name="chevron-right" size={14} color={c.mutedForeground} />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </View>
        </>
      )}

      {/* Today's Ride */}
      <Text style={s.sectionTitle}>TODAY'S RIDE</Text>
      {todayWorkout ? (
        <TouchableOpacity
          style={[s.rideCard, todayDone && s.rideCardDone]}
          onPress={() => router.push('/todays-ride')}
          activeOpacity={0.85}
        >
          <View style={s.rideCardTop}>
            <View>
              <View style={[s.typeBadge, { backgroundColor: typeColor(todayWorkout.type) + '22' }]}>
                <Text style={[s.typeBadgeText, { color: typeColor(todayWorkout.type) }]}>
                  {typeLabel(todayWorkout.type)}
                </Text>
              </View>
              <Text style={s.rideTitle}>{todayWorkout.title}</Text>
            </View>
            {todayDone ? (
              <View style={s.doneChip}>
                <Feather name="check-circle" size={16} color={c.success} />
                <Text style={s.doneText}>Done</Text>
              </View>
            ) : (
              <Feather name="chevron-right" size={22} color={c.mutedForeground} />
            )}
          </View>

          {todayWorkout.type !== 'rest' && (
            <>
              <View style={s.stats}>
                <StatBox label="Duration" value={formatDuration(todayWorkout.durationMins)} colors={c} />
                <View style={s.statDivider} />
                <StatBox label="Load" value={String(todayWorkout.tss)} colors={c} />
                <View style={s.statDivider} />
                <StatBox label="Intensity" value={todayWorkout.estimatedIF.toFixed(2)} colors={c} />
              </View>
              <View style={s.coachNote}>
                <Feather name="message-square" size={14} color={c.primary} style={{ marginTop: 1 }} />
                <Text style={s.coachNoteText} numberOfLines={3}>{todayWorkout.coachNotes}</Text>
              </View>
            </>
          )}

          {todayWorkout.type === 'rest' && (
            <View style={s.restNote}>
              <Feather name="moon" size={16} color={c.mutedForeground} />
              <Text style={s.restNoteText}>Rest day — your body is adapting</Text>
            </View>
          )}
        </TouchableOpacity>
      ) : (
        <View style={s.emptyCard}>
          <Feather name="moon" size={28} color={c.mutedForeground} />
          <Text style={s.emptyText}>
            {profile ? 'No ride today' : 'No workout scheduled'}
          </Text>
          <Text style={s.emptySubText}>
            {profile
              ? 'Enjoy the rest — your body is adapting.'
              : 'Complete your rider profile to generate your plan.'}
          </Text>
        </View>
      )}

      {/* Next Workout */}
      {nextWorkout && nextWorkout.type !== 'rest' && (
        <>
          <Text style={s.sectionTitle}>TOMORROW</Text>
          {/* Left accent bar + content */}
          <View style={s.nextCard}>
            <View style={[s.nextAccentBar, { backgroundColor: typeColor(nextWorkout.type) }]} />
            <View style={s.nextCardContent}>
              <View style={[s.typeBadge, { backgroundColor: typeColor(nextWorkout.type) + '22' }]}>
                <Text style={[s.typeBadgeText, { color: typeColor(nextWorkout.type) }]}>
                  {typeLabel(nextWorkout.type)}
                </Text>
              </View>
              <Text style={s.nextTitle}>{nextWorkout.title}</Text>
              <View style={s.nextStats}>
                <Text style={s.nextStat}>{formatDuration(nextWorkout.durationMins)}</Text>
                <Text style={s.nextStatDot}>·</Text>
                <Text style={s.nextStat}>{nextWorkout.tss} load</Text>
              </View>
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
}

function StatBox({ label, value, colors: c }: { label: string; value: string; colors: any }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: D.statRowPad }}>
      <Text style={{ fontSize: 20, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold' }}>{value}</Text>
      <Text style={{ fontSize: 11, color: c.mutedForeground, marginTop: 2, fontFamily: 'Inter_500Medium' }}>{label}</Text>
    </View>
  );
}

function makeStyles(c: any, insets: any) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: c.background },
    content: {
      paddingHorizontal: 20,
      paddingTop: Platform.OS === 'web' ? 80 : insets.top + 20,
      paddingBottom: Platform.OS === 'web' ? 34 + 84 : insets.bottom + 100,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: D.sectionGap,
    },
    greeting: { fontSize: 14, color: c.mutedForeground, fontFamily: 'Inter_400Regular' },
    name: { fontSize: 28, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold', marginTop: 2 },
    ftpBadge: {
      backgroundColor: c.card, borderRadius: D.radius.md, paddingHorizontal: 14, paddingVertical: 12,
      alignItems: 'center', borderWidth: 1, borderColor: c.border, minWidth: 64,
    },
    ftpLabel: { fontSize: 10, color: c.mutedForeground, fontFamily: 'Inter_500Medium', letterSpacing: 1 },
    ftpValue: { fontSize: 17, fontWeight: '700' as const, color: c.primary, fontFamily: 'Inter_700Bold', marginTop: 1 },
    sectionTitle: {
      ...D.sectionLabel,
      color: c.mutedForeground,
    },

    // ── Check-in ─────────────────────────────────────────────────────────
    checkinCard: {
      backgroundColor: c.card, borderRadius: D.radius.xl, padding: 20,
      borderWidth: 1, borderColor: c.border, marginBottom: D.sectionGap,
    },
    checkinPrompt: {
      fontSize: 14, color: c.foreground, fontFamily: 'Inter_500Medium',
      fontWeight: '500' as const, marginBottom: 14, lineHeight: D.bodyLine,
    },
    checkinOptions: { gap: 8 },
    checkinOption: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: c.secondary, borderRadius: D.radius.md, paddingVertical: 13, paddingHorizontal: 16,
      borderWidth: 1, borderColor: c.border,
    },
    checkinOptionDot: { width: 10, height: 10, borderRadius: 5 },
    checkinOptionLabel: { flex: 1, fontSize: 14, color: c.foreground, fontFamily: 'Inter_500Medium', fontWeight: '500' as const },
    checkinDoneRow: {
      flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10,
    },
    checkinDot: { width: 10, height: 10, borderRadius: 5 },
    checkinDoneLabel: { flex: 1, fontSize: 13, color: c.foreground, fontFamily: 'Inter_600SemiBold', fontWeight: '600' as const },
    checkinCoachNote: {
      fontSize: 13, color: c.mutedForeground, fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine,
    },

    // ── Today's ride ──────────────────────────────────────────────────────
    rideCard: {
      backgroundColor: c.card, borderRadius: D.radius.lg, padding: D.cardPad,
      borderWidth: 1, borderColor: c.border, marginBottom: D.sectionGap,
    },
    rideCardDone: { borderColor: c.success + '44', opacity: 0.85 },
    rideCardTop: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14,
    },
    typeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: D.radius.xs, marginBottom: 8, alignSelf: 'flex-start' },
    typeBadgeText: { fontSize: 11, fontWeight: '600' as const, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.5 },
    rideTitle: { fontSize: 20, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold' },
    doneChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    doneText: { fontSize: 13, color: c.success, fontFamily: 'Inter_500Medium' },
    stats: {
      flexDirection: 'row', backgroundColor: c.secondary, borderRadius: D.radius.md,
      marginBottom: 14,
    },
    statDivider: { width: 1, backgroundColor: c.border },
    coachNote: {
      flexDirection: 'row', gap: 8, backgroundColor: c.primary + '11', borderRadius: D.radius.md, padding: 12,
    },
    coachNoteText: { flex: 1, fontSize: 13, color: c.foreground, fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine },
    restNote: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
    restNoteText: { fontSize: 14, color: c.mutedForeground, fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine },
    emptyCard: {
      backgroundColor: c.card, borderRadius: D.radius.lg, padding: 32,
      alignItems: 'center', gap: 8, borderWidth: 1, borderColor: c.border, marginBottom: D.sectionGap,
    },
    emptyText: { fontSize: 16, color: c.foreground, fontFamily: 'Inter_600SemiBold' },
    emptySubText: { fontSize: 13, color: c.mutedForeground, textAlign: 'center' as const, fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine },

    // ── Tomorrow ──────────────────────────────────────────────────────────
    nextCard: {
      flexDirection: 'row', backgroundColor: c.card, borderRadius: D.radius.lg,
      borderWidth: 1, borderColor: c.border, marginBottom: D.sectionGap, overflow: 'hidden',
    },
    nextAccentBar: {
      width: 4,
    },
    nextCardContent: {
      flex: 1, padding: 16,
    },
    nextTitle: { fontSize: 16, fontWeight: '600' as const, color: c.foreground, fontFamily: 'Inter_600SemiBold', marginTop: 6 },
    nextStats: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 },
    nextStat: { fontSize: 13, color: c.mutedForeground, fontFamily: 'Inter_400Regular' },
    nextStatDot: { color: c.mutedForeground, fontSize: 13 },
  });
}
