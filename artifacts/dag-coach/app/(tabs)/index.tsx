import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { D, DAG } from '@/constants/design';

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

function typeLabel(type: string): string {
  const map: Record<string, string> = {
    endurance: 'ENDURANCE', tempo: 'TEMPO', threshold: 'THRESHOLD',
    vo2max: 'VO2MAX', recovery: 'RECOVERY', rest: 'REST',
  };
  return map[type] ?? type.toUpperCase();
}

// ── Check-in options using brand colours only ─────────────────────────────
const CHECKIN_OPTIONS = [
  { key: 'great',          label: 'Ready to push',  color: DAG.pink,   textColor: '#FFFFFF' },
  { key: 'good',           label: 'Feeling good',   color: DAG.orange, textColor: '#FFFFFF' },
  { key: 'tired',          label: 'A bit tired',    color: DAG.yellow, textColor: DAG.black  },
  { key: 'not_feeling_it', label: 'Not feeling it', color: '#333333',  textColor: '#FFFFFF' },
] as const;

type CheckinKey = typeof CHECKIN_OPTIONS[number]['key'];

function checkinCoachResponse(feeling: CheckinKey, workoutType: string): string {
  const isHard = workoutType === 'threshold' || workoutType === 'vo2max' || workoutType === 'tempo';
  const typeName = workoutType === 'vo2max' ? 'VO2max' : workoutType;
  switch (feeling) {
    case 'great':
      if (isHard) return `High energy — perfect timing. Go into today's ${typeName} session focused and trust what you've built.`;
      if (workoutType === 'endurance') return `Good energy. Stay in Zone 2 and let the aerobic work do its job — the adaptation happens at this pace, not the one that feels harder.`;
      return `Feeling great is a gift. Enjoy today's session.`;
    case 'good':
      return `That's a solid place to train from. Stick to today's session and trust the work — fitness is built in days exactly like this one.`;
    case 'tired':
      if (isHard) return `Noted. Take today's target down 5–10% and ride within yourself. A backed-off session you can execute well is worth more than grinding through at full tilt.`;
      return `Noted. Today's session is lower intensity by design — keep it fully comfortable. You'll come out the other side fresher for it.`;
    case 'not_feeling_it':
      if (workoutType === 'rest') return `Rest days are made for exactly this feeling. Nothing to do — your body is doing the work right now.`;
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

  const todayWorkout = getWorkoutForDate(todayStr);
  const nextWorkout  = getWorkoutForDate(tomorrowStr);
  const todayDone    = todayWorkout ? isRideCompleted(todayWorkout.id) : false;
  const name         = profile?.name?.split(' ')[0] ?? 'Rider';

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

      {/* ── Header ── */}
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>{greeting()}</Text>
          <Text style={s.name}>{name}</Text>
        </View>
        {profile && (
          <LinearGradient colors={DAG.gradient} start={DAG.start} end={DAG.end} style={s.ftpBadge}>
            <Text style={s.ftpLabel}>BASE</Text>
            <Text style={s.ftpValue}>{profile.ftp}w</Text>
          </LinearGradient>
        )}
      </View>

      {/* ── Today's Ride — HERO gradient card ── */}
      <Text style={s.sectionTitle}>TODAY'S RIDE</Text>
      {todayWorkout ? (
        <TouchableOpacity onPress={() => router.push('/todays-ride')} activeOpacity={0.88}>
          <LinearGradient
            colors={todayDone ? ['#2A2A2A', '#1A1A1A'] : DAG.gradient}
            start={DAG.start}
            end={DAG.end}
            style={s.rideCard}
          >
            <View style={s.rideCardTop}>
              <View>
                <View style={s.typeBadge}>
                  <Text style={s.typeBadgeText}>{typeLabel(workoutType)}</Text>
                </View>
                <Text style={s.rideTitle}>{todayWorkout.title}</Text>
              </View>
              {todayDone ? (
                <View style={s.doneChip}>
                  <Feather name="check-circle" size={18} color="#FFFFFF" />
                  <Text style={s.doneText}>Done</Text>
                </View>
              ) : (
                <View style={s.goChip}>
                  <Feather name="play" size={15} color="#FFFFFF" />
                  <Text style={s.goText}>Ride</Text>
                </View>
              )}
            </View>

            {workoutType !== 'rest' && (
              <>
                <View style={s.statsRow}>
                  <StatItem label="Duration" value={formatDuration(todayWorkout.durationMins)} />
                  <View style={s.statLine} />
                  <StatItem label="Load" value={String(todayWorkout.tss)} />
                  <View style={s.statLine} />
                  <StatItem label="Intensity" value={todayWorkout.estimatedIF.toFixed(2)} />
                </View>
                <View style={s.coachNote}>
                  <Feather name="message-square" size={13} color="rgba(255,255,255,0.8)" />
                  <Text style={s.coachNoteText} numberOfLines={3}>{todayWorkout.coachNotes}</Text>
                </View>
              </>
            )}

            {workoutType === 'rest' && (
              <View style={s.restNote}>
                <Feather name="moon" size={15} color="rgba(255,255,255,0.7)" />
                <Text style={s.restNoteText}>Rest day — your body is adapting</Text>
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>
      ) : (
        <View style={s.emptyCard}>
          <Feather name="moon" size={28} color={c.mutedForeground} />
          <Text style={s.emptyText}>{profile ? 'No ride today' : 'No workout scheduled'}</Text>
          <Text style={s.emptySubText}>
            {profile ? 'Enjoy the rest — your body is adapting.' : 'Complete your rider profile to generate your plan.'}
          </Text>
        </View>
      )}

      {/* ── Coach Check-In ── */}
      {profile && checkinLoaded && (
        <>
          <Text style={[s.sectionTitle, { marginTop: 4 }]}>COACH CHECK-IN</Text>
          <View style={s.checkinCard}>
            {checkin ? (
              <View>
                <View style={s.checkinDoneRow}>
                  <View style={[
                    s.checkinDoneIcon,
                    { backgroundColor: (CHECKIN_OPTIONS.find(o => o.key === checkin)?.color ?? DAG.orange) + '30' },
                  ]}>
                    <View style={[
                      s.checkinDot,
                      { backgroundColor: CHECKIN_OPTIONS.find(o => o.key === checkin)?.color ?? DAG.orange },
                    ]} />
                  </View>
                  <Text style={s.checkinDoneLabel}>
                    {CHECKIN_OPTIONS.find(o => o.key === checkin)?.label ?? checkin}
                  </Text>
                  <TouchableOpacity onPress={clearCheckin} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Feather name="refresh-cw" size={13} color={c.mutedForeground} />
                  </TouchableOpacity>
                </View>
                <Text style={s.checkinCoachNote}>{checkinCoachResponse(checkin, workoutType)}</Text>
              </View>
            ) : (
              <View>
                <Text style={s.checkinPrompt}>How are you feeling before today's session?</Text>
                <View style={s.checkinOptions}>
                  {CHECKIN_OPTIONS.map(opt => (
                    <TouchableOpacity
                      key={opt.key}
                      style={[s.checkinOption, { backgroundColor: opt.color + '22', borderColor: opt.color + '55' }]}
                      onPress={() => handleCheckin(opt.key)}
                      activeOpacity={0.75}
                    >
                      <View style={[s.checkinColorDot, { backgroundColor: opt.color }]} />
                      <Text style={[s.checkinOptionLabel, { color: opt.color === DAG.yellow ? DAG.yellow : '#FFFFFF' }]}>
                        {opt.label}
                      </Text>
                      <Feather name="chevron-right" size={14} color={opt.color + 'AA'} />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </View>
        </>
      )}

      {/* ── Tomorrow ── */}
      {nextWorkout && nextWorkout.type !== 'rest' && (
        <>
          <Text style={s.sectionTitle}>TOMORROW</Text>
          <View style={s.nextCard}>
            <View style={[s.nextAccentBar, { backgroundColor: DAG.orange }]} />
            <View style={s.nextCardContent}>
              <View style={s.nextBadge}>
                <Text style={s.nextBadgeText}>{typeLabel(nextWorkout.type)}</Text>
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

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: D.statRowPad }}>
      <Text style={{ fontSize: 22, fontWeight: '700' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold' }}>
        {value}
      </Text>
      <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 2, fontFamily: 'Inter_500Medium' }}>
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
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
      marginBottom: D.sectionGap,
    },
    greeting: { fontSize: 13, color: DAG.orange, fontFamily: 'Inter_600SemiBold', fontWeight: '600' as const },
    name:     { fontSize: 30, fontWeight: '700' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold', marginTop: 3 },
    ftpBadge: {
      borderRadius: D.radius.md, paddingHorizontal: 14, paddingVertical: 12,
      alignItems: 'center', minWidth: 68,
    },
    ftpLabel: { fontSize: 10, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_700Bold', letterSpacing: 1.2 },
    ftpValue: { fontSize: 18, fontWeight: '700' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold', marginTop: 1 },

    // ── Section title ──────────────────────────────────────────────────────
    sectionTitle: { ...D.sectionLabel, color: DAG.orange, marginBottom: 12 },

    // ── Hero ride card ─────────────────────────────────────────────────────
    rideCard: {
      borderRadius: D.radius.xl, padding: D.cardPad,
      marginBottom: D.sectionGap,
    },
    rideCardTop: {
      flexDirection: 'row', justifyContent: 'space-between',
      alignItems: 'flex-start', marginBottom: 16,
    },
    typeBadge: {
      backgroundColor: 'rgba(255,255,255,0.22)',
      paddingHorizontal: 10, paddingVertical: 4,
      borderRadius: D.radius.xs, marginBottom: 8, alignSelf: 'flex-start',
    },
    typeBadgeText: { fontSize: 11, fontWeight: '700' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold', letterSpacing: 1 },
    rideTitle:    { fontSize: 22, fontWeight: '700' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold' },
    doneChip: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: D.radius.sm,
      paddingHorizontal: 10, paddingVertical: 6,
    },
    doneText: { fontSize: 13, color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontWeight: '600' as const },
    goChip: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: D.radius.sm,
      paddingHorizontal: 12, paddingVertical: 8,
    },
    goText: { fontSize: 14, fontFamily: 'Inter_700Bold', fontWeight: '700' as const, color: '#FFFFFF' },
    statsRow: { flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: D.radius.md, marginBottom: 14 },
    statLine: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)' },
    coachNote: {
      flexDirection: 'row', gap: 8,
      backgroundColor: 'rgba(0,0,0,0.2)', borderRadius: D.radius.md, padding: 12,
    },
    coachNoteText: { flex: 1, fontSize: 13, color: 'rgba(255,255,255,0.9)', fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine },
    restNote:     { flexDirection: 'row', alignItems: 'center', gap: 8 },
    restNoteText: { fontSize: 14, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine },

    emptyCard: {
      backgroundColor: c.card, borderRadius: D.radius.lg, padding: 32,
      alignItems: 'center', gap: 8, marginBottom: D.sectionGap,
    },
    emptyText:    { fontSize: 16, color: '#FFFFFF', fontFamily: 'Inter_600SemiBold' },
    emptySubText: { fontSize: 13, color: c.mutedForeground, textAlign: 'center' as const, fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine },

    // ── Check-in ──────────────────────────────────────────────────────────
    checkinCard: {
      backgroundColor: c.card, borderRadius: D.radius.xl, padding: 20,
      borderLeftWidth: 3, borderLeftColor: DAG.pink,
      marginBottom: D.sectionGap,
    },
    checkinPrompt: {
      fontSize: 15, color: '#FFFFFF', fontFamily: 'Inter_600SemiBold',
      fontWeight: '600' as const, marginBottom: 14, lineHeight: D.bodyLine,
    },
    checkinOptions: { gap: 8 },
    checkinOption:  {
      flexDirection: 'row', alignItems: 'center', gap: 12,
      borderRadius: D.radius.md, paddingVertical: 14, paddingHorizontal: 16,
      borderWidth: 1,
    },
    checkinColorDot: { width: 11, height: 11, borderRadius: 6 },
    checkinOptionLabel: {
      flex: 1, fontSize: 15, fontFamily: 'Inter_500Medium', fontWeight: '500' as const,
    },
    checkinDoneRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
    checkinDoneIcon: {
      width: 28, height: 28, borderRadius: 14,
      alignItems: 'center', justifyContent: 'center',
    },
    checkinDot: { width: 10, height: 10, borderRadius: 5 },
    checkinDoneLabel: { flex: 1, fontSize: 14, color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontWeight: '600' as const },
    checkinCoachNote: { fontSize: 14, color: c.mutedForeground, fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine },

    // ── Tomorrow ──────────────────────────────────────────────────────────
    nextCard: {
      flexDirection: 'row', backgroundColor: c.card,
      borderRadius: D.radius.lg, marginBottom: D.sectionGap, overflow: 'hidden',
    },
    nextAccentBar: { width: 4 },
    nextCardContent: { flex: 1, padding: 16 },
    nextBadge: {
      backgroundColor: DAG.orange + '30', borderRadius: D.radius.xs,
      paddingHorizontal: 8, paddingVertical: 4,
      alignSelf: 'flex-start', marginBottom: 6,
    },
    nextBadgeText:  { fontSize: 11, fontWeight: '700' as const, color: DAG.orange, fontFamily: 'Inter_700Bold', letterSpacing: 0.8 },
    nextTitle:      { fontSize: 16, fontWeight: '600' as const, color: '#FFFFFF', fontFamily: 'Inter_600SemiBold' },
    nextStats:      { flexDirection: 'row', alignItems: 'center', marginTop: 5, gap: 6 },
    nextStat:       { fontSize: 13, color: c.mutedForeground, fontFamily: 'Inter_400Regular' },
    nextStatDot:    { color: c.mutedForeground, fontSize: 13 },
  });
}
