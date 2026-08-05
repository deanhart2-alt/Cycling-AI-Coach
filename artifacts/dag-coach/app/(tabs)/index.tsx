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
// Brand-colour coded: green = great, orange = good, pink = tired, neutral = not feeling it

const CHECKIN_OPTIONS = [
  { key: 'great',          label: 'Ready to push',  color: '#30D158' },
  { key: 'good',           label: 'Feeling good',   color: '#FF5A00' },
  { key: 'tired',          label: 'A bit tired',    color: '#FF2D8A' },
  { key: 'not_feeling_it', label: 'Not feeling it', color: '#9A9A9E' },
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
  const zc = typeColor(workoutType);

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* ── Header ── */}
      <View style={s.header}>
        <View style={s.headerLeft}>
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

      {/* ── Coach Check-In ── */}
      {profile && checkinLoaded && (
        <>
          <Text style={s.sectionTitle}>COACH CHECK-IN</Text>
          <View style={s.checkinCard}>
            {checkin ? (
              <View>
                <View style={s.checkinDoneRow}>
                  <View style={[
                    s.checkinDoneIcon,
                    { backgroundColor: (CHECKIN_OPTIONS.find(o => o.key === checkin)?.color ?? c.success) + '25' },
                  ]}>
                    <View style={[
                      s.checkinDot,
                      { backgroundColor: CHECKIN_OPTIONS.find(o => o.key === checkin)?.color ?? c.success },
                    ]} />
                  </View>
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
                      <View style={[s.checkinColorDot, { backgroundColor: opt.color }]} />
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

      {/* ── Today's Ride ── */}
      <Text style={s.sectionTitle}>TODAY'S RIDE</Text>
      {todayWorkout ? (
        <TouchableOpacity
          style={[
            s.rideCard,
            { borderColor: todayDone ? (c.success + '50') : (zc + '60') },
            todayDone && s.rideCardDone,
          ]}
          onPress={() => router.push('/todays-ride')}
          activeOpacity={0.85}
        >
          {/* Zone tint strip across top */}
          <View style={[s.rideCardStrip, { backgroundColor: zc + '28' }]}>
            <View style={s.rideCardTop}>
              <View>
                <View style={[s.typeBadge, { backgroundColor: zc + '30' }]}>
                  <Text style={[s.typeBadgeText, { color: zc }]}>
                    {typeLabel(todayWorkout.type)}
                  </Text>
                </View>
                <Text style={s.rideTitle}>{todayWorkout.title}</Text>
              </View>
              {todayDone ? (
                <View style={s.doneChip}>
                  <Feather name="check-circle" size={18} color={c.success} />
                  <Text style={s.doneText}>Done</Text>
                </View>
              ) : (
                <View style={[s.goChip, { backgroundColor: zc + '25' }]}>
                  <Feather name="play" size={14} color={zc} />
                  <Text style={[s.goText, { color: zc }]}>Ride</Text>
                </View>
              )}
            </View>
          </View>

          {todayWorkout.type !== 'rest' && (
            <View style={s.rideCardBody}>
              <View style={s.stats}>
                <StatBox label="Duration" value={formatDuration(todayWorkout.durationMins)} accent={c.primary} colors={c} />
                <View style={s.statDivider} />
                <StatBox label="Load" value={String(todayWorkout.tss)} accent={c.accent} colors={c} />
                <View style={s.statDivider} />
                <StatBox label="Intensity" value={todayWorkout.estimatedIF.toFixed(2)} accent={c.success} colors={c} />
              </View>
              <View style={s.coachNote}>
                <Feather name="message-square" size={14} color={c.accent} style={{ marginTop: 1 }} />
                <Text style={s.coachNoteText} numberOfLines={3}>{todayWorkout.coachNotes}</Text>
              </View>
            </View>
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

      {/* ── Tomorrow ── */}
      {nextWorkout && nextWorkout.type !== 'rest' && (
        <>
          <Text style={s.sectionTitle}>TOMORROW</Text>
          <View style={s.nextCard}>
            <View style={[s.nextAccentBar, { backgroundColor: typeColor(nextWorkout.type) }]} />
            <View style={s.nextCardContent}>
              <View style={[s.typeBadge, { backgroundColor: typeColor(nextWorkout.type) + '30' }]}>
                <Text style={[s.typeBadgeText, { color: typeColor(nextWorkout.type) }]}>
                  {typeLabel(nextWorkout.type)}
                </Text>
              </View>
              <Text style={s.nextTitle}>{nextWorkout.title}</Text>
              <View style={s.nextStats}>
                <Feather name="clock" size={12} color={c.mutedForeground} />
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

function StatBox({ label, value, accent, colors: c }: {
  label: string; value: string; accent: string; colors: any;
}) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: D.statRowPad }}>
      <Text style={{
        fontSize: 22, fontWeight: '700' as const, color: accent,
        fontFamily: 'Inter_700Bold',
      }}>{value}</Text>
      <Text style={{ fontSize: 11, color: c.mutedForeground, marginTop: 2, fontFamily: 'Inter_500Medium' }}>
        {label}
      </Text>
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

    // ── Header ────────────────────────────────────────────────────────────
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: D.sectionGap,
    },
    headerLeft: { flex: 1 },
    greeting: {
      fontSize: 13, color: c.accent, fontFamily: 'Inter_600SemiBold',
      fontWeight: '600' as const, letterSpacing: 0.3,
    },
    name: {
      fontSize: 30, fontWeight: '700' as const, color: c.foreground,
      fontFamily: 'Inter_700Bold', marginTop: 3,
    },
    ftpBadge: {
      backgroundColor: c.accent + '18',
      borderRadius: D.radius.md,
      paddingHorizontal: 14,
      paddingVertical: 12,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: c.accent + '50',
      minWidth: 64,
    },
    ftpLabel: {
      fontSize: 10, color: c.accent, fontFamily: 'Inter_600SemiBold',
      letterSpacing: 1.2, fontWeight: '600' as const,
    },
    ftpValue: {
      fontSize: 17, fontWeight: '700' as const, color: c.accent,
      fontFamily: 'Inter_700Bold', marginTop: 1,
    },

    // ── Section title ──────────────────────────────────────────────────────
    sectionTitle: {
      ...D.sectionLabel,
      color: c.primary,
    },

    // ── Check-in ──────────────────────────────────────────────────────────
    checkinCard: {
      backgroundColor: c.card,
      borderRadius: D.radius.xl,
      padding: 20,
      borderWidth: 1,
      borderColor: c.primary + '45',
      marginBottom: D.sectionGap,
    },
    checkinPrompt: {
      fontSize: 15, color: c.foreground, fontFamily: 'Inter_600SemiBold',
      fontWeight: '600' as const, marginBottom: 14, lineHeight: D.bodyLine,
    },
    checkinOptions: { gap: 8 },
    checkinOption: {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      backgroundColor: c.secondary, borderRadius: D.radius.md,
      paddingVertical: 14, paddingHorizontal: 16,
      borderWidth: 1, borderColor: c.border,
    },
    checkinColorDot: {
      width: 11, height: 11, borderRadius: 6,
    },
    checkinOptionLabel: {
      flex: 1, fontSize: 15, color: c.foreground,
      fontFamily: 'Inter_500Medium', fontWeight: '500' as const,
    },
    checkinDoneRow: {
      flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10,
    },
    checkinDoneIcon: {
      width: 26, height: 26, borderRadius: 13,
      alignItems: 'center', justifyContent: 'center',
    },
    checkinDot: { width: 10, height: 10, borderRadius: 5 },
    checkinDoneLabel: {
      flex: 1, fontSize: 14, color: c.foreground,
      fontFamily: 'Inter_600SemiBold', fontWeight: '600' as const,
    },
    checkinCoachNote: {
      fontSize: 14, color: c.mutedForeground, fontFamily: 'Inter_400Regular',
      lineHeight: D.bodyLine,
    },

    // ── Today's ride ──────────────────────────────────────────────────────
    rideCard: {
      borderRadius: D.radius.xl,
      borderWidth: 1.5,
      marginBottom: D.sectionGap,
      overflow: 'hidden',
      backgroundColor: c.card,
    },
    rideCardDone: { opacity: 0.85 },
    rideCardStrip: {
      paddingHorizontal: D.cardPad,
      paddingTop: D.cardPad,
      paddingBottom: 12,
    },
    rideCardBody: {
      paddingHorizontal: D.cardPad,
      paddingBottom: D.cardPad,
    },
    rideCardTop: {
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    },
    typeBadge: {
      paddingHorizontal: 10, paddingVertical: 4, borderRadius: D.radius.xs,
      marginBottom: 8, alignSelf: 'flex-start',
    },
    typeBadgeText: {
      fontSize: 11, fontWeight: '700' as const, fontFamily: 'Inter_700Bold', letterSpacing: 0.8,
    },
    rideTitle: {
      fontSize: 21, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold',
    },
    doneChip: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      backgroundColor: c.success + '20', borderRadius: D.radius.sm,
      paddingHorizontal: 10, paddingVertical: 6,
    },
    doneText: { fontSize: 13, color: c.success, fontFamily: 'Inter_600SemiBold', fontWeight: '600' as const },
    goChip: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      borderRadius: D.radius.sm, paddingHorizontal: 10, paddingVertical: 6,
    },
    goText: { fontSize: 13, fontFamily: 'Inter_600SemiBold', fontWeight: '600' as const },
    stats: {
      flexDirection: 'row', backgroundColor: c.secondary, borderRadius: D.radius.md,
      marginBottom: 12, marginTop: 10,
    },
    statDivider: { width: 1, backgroundColor: c.border },
    coachNote: {
      flexDirection: 'row', gap: 8,
      backgroundColor: c.accent + '14', borderRadius: D.radius.md, padding: 12,
    },
    coachNoteText: {
      flex: 1, fontSize: 13, color: c.foreground, fontFamily: 'Inter_400Regular',
      lineHeight: D.bodyLine,
    },
    restNote: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: D.cardPad, paddingTop: 0 },
    restNoteText: { fontSize: 14, color: c.mutedForeground, fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine },
    emptyCard: {
      backgroundColor: c.card, borderRadius: D.radius.lg, padding: 32,
      alignItems: 'center', gap: 8, borderWidth: 1, borderColor: c.border, marginBottom: D.sectionGap,
    },
    emptyText: { fontSize: 16, color: c.foreground, fontFamily: 'Inter_600SemiBold' },
    emptySubText: {
      fontSize: 13, color: c.mutedForeground, textAlign: 'center' as const,
      fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine,
    },

    // ── Tomorrow ──────────────────────────────────────────────────────────
    nextCard: {
      flexDirection: 'row', backgroundColor: c.card, borderRadius: D.radius.lg,
      borderWidth: 1, borderColor: c.border, marginBottom: D.sectionGap, overflow: 'hidden',
    },
    nextAccentBar: { width: 5 },
    nextCardContent: { flex: 1, padding: 16 },
    nextTitle: {
      fontSize: 16, fontWeight: '600' as const, color: c.foreground,
      fontFamily: 'Inter_600SemiBold', marginTop: 6,
    },
    nextStats: { flexDirection: 'row', alignItems: 'center', marginTop: 5, gap: 6 },
    nextStat: { fontSize: 13, color: c.mutedForeground, fontFamily: 'Inter_400Regular' },
    nextStatDot: { color: c.mutedForeground, fontSize: 13 },
  });
}
