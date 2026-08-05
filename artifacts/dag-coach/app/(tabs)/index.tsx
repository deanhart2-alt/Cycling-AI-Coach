import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  useFonts,
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
} from '@expo-google-fonts/inter';

import { useApp } from '@/context/AppContext';
import { T } from '@/constants/theme';
import {
  WorkoutCard, SectionHeader, StandardCard, StatTile, formatDuration,
} from '@/components/dag';

// ── Types ─────────────────────────────────────────────────────────────────────

type CheckinKey = 'great' | 'good' | 'tired' | 'not_feeling';

const CHECKIN_OPTIONS: { key: CheckinKey; label: string; color: string }[] = [
  { key: 'great',       label: 'Ready to push',  color: T.colors.pink   },
  { key: 'good',        label: 'Feeling good',    color: T.colors.orange },
  { key: 'tired',       label: 'A bit tired',     color: T.colors.yellow },
  { key: 'not_feeling', label: 'Need easy day',   color: '#666666'       },
];

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
  });
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const { profile, getWorkoutForDate, isRideCompleted } = useApp();

  const todayStr   = new Date().toISOString().split('T')[0];
  const tomorrow   = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const todayWorkout    = getWorkoutForDate(todayStr);
  const tomorrowWorkout = getWorkoutForDate(tomorrowStr);
  const todayDone       = todayWorkout ? isRideCompleted(todayWorkout.id) : false;
  const name            = profile?.name?.split(' ')[0] ?? 'Rider';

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

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: T.colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={T.colors.orange} />
      </View>
    );
  }

  const selectedOption = CHECKIN_OPTIONS.find(o => o.key === checkin);

  return (
    <ScrollView
      style={[s.root, { backgroundColor: T.colors.background }]}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 96 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>{greeting()}</Text>
          <Text style={s.name}>{name}</Text>
        </View>
        {profile && (
          <StatTile
            value={`${profile.ftp}w`}
            label="BASE"
            style={s.ftpTile}
          />
        )}
      </View>

      {/* ── Today's Ride — WorkoutCard is the screen's ONE HeroCard ────── */}
      <SectionHeader label="TODAY'S RIDE" style={s.sectionGap} />
      <WorkoutCard
        workout={todayWorkout ?? null}
        isToday
        isDone={todayDone}
        onPress={() => router.push('/todays-ride')}
      />

      {/* ── Check-in ───────────────────────────────────────────────────── */}
      <SectionHeader label="HOW ARE YOU FEELING?" style={s.sectionGap} />
      <StandardCard style={s.checkinCard}>
        {!checkinLoaded ? (
          <ActivityIndicator color={T.colors.orange} />
        ) : checkin && selectedOption ? (
          /* Done state */
          <View style={s.checkinDone}>
            <View style={[s.dot, { backgroundColor: selectedOption.color }]} />
            <Text style={s.checkinDoneLabel}>{selectedOption.label}</Text>
            <TouchableOpacity onPress={clearCheckin}>
              <Text style={s.changeLink}>Change</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* Options */
          <>
            <Text style={s.checkinPrompt}>Log your energy before you ride.</Text>
            {CHECKIN_OPTIONS.map((opt, i) => (
              <TouchableOpacity
                key={opt.key}
                style={[s.checkinRow, i < CHECKIN_OPTIONS.length - 1 && s.checkinDivider]}
                onPress={() => handleCheckin(opt.key)}
                activeOpacity={0.7}
              >
                <View style={[s.dot, { backgroundColor: opt.color }]} />
                <Text style={s.checkinLabel}>{opt.label}</Text>
                <Feather name="chevron-right" size={14} color={T.colors.textDim} />
              </TouchableOpacity>
            ))}
          </>
        )}
      </StandardCard>

      {/* ── Tomorrow ───────────────────────────────────────────────────── */}
      {tomorrowWorkout && (
        <>
          <SectionHeader label="TOMORROW" style={s.sectionGap} />
          <StandardCard onPress={() => router.push('/planner')} style={s.tomorrowCard}>
            <View style={s.tomorrowInner}>
              <View style={s.accentBar} />
              <View style={s.tomorrowInfo}>
                <Text style={s.tomorrowType}>
                  {tomorrowWorkout.type.toUpperCase()}
                </Text>
                <Text style={s.tomorrowTitle}>{tomorrowWorkout.title}</Text>
                <Text style={s.tomorrowMeta}>
                  {formatDuration(tomorrowWorkout.durationMins)} · TSS {tomorrowWorkout.tss}
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color={T.colors.textDim} />
            </View>
          </StandardCard>
        </>
      )}
    </ScrollView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root:    { flex: 1 },
  content: { paddingHorizontal: 20 },

  // Header
  header: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
    marginBottom:   T.space.xl,
  },
  greeting: {
    ...T.type.caption,
    color: T.colors.textMuted,
  },
  name: {
    ...T.type.hero,
    fontSize: 28,
  },
  ftpTile: {
    flex:            undefined,
    minWidth:        72,
    maxWidth:        80,
    backgroundColor: T.colors.orange,   // solid bright orange — no rgba-over-black muddy cast
  },

  // Section spacing — 8pt grid
  sectionGap: { marginTop: T.space.xl, marginBottom: T.space.sm },

  // Check-in
  checkinCard: { paddingVertical: T.space.md },
  checkinPrompt: {
    ...T.type.caption,
    marginBottom: T.space.sm,
    paddingHorizontal: T.space.xs,
  },
  checkinRow: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             12,
    paddingVertical: T.space.md,
    paddingHorizontal: T.space.xs,
  },
  checkinDivider: {
    borderBottomWidth:  StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  dot: {
    width: 10, height: 10, borderRadius: 5,
  },
  checkinLabel: {
    flex:       1,
    ...T.type.body,
    fontSize:   15,
  },
  checkinDone: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           10,
    paddingVertical: T.space.xs,
    paddingHorizontal: T.space.xs,
  },
  checkinDoneLabel: {
    flex: 1,
    ...T.type.body,
    fontSize: 15,
  },
  changeLink: {
    ...T.type.caption,
    color:      T.colors.pink,   // pink = interactive link
    fontFamily: 'Inter_600SemiBold',
  },

  // Tomorrow
  tomorrowCard: { padding: 0, overflow: 'hidden' },
  tomorrowInner: {
    flexDirection: 'row',
    alignItems:    'center',
    padding:       T.space.md,
    gap:           T.space.md,
  },
  accentBar: {
    width:         3,
    alignSelf:     'stretch',
    borderRadius:  2,
    backgroundColor: T.colors.orange,
  },
  tomorrowInfo: { flex: 1 },
  tomorrowType: {
    ...T.type.caption,
    fontFamily:    'Inter_700Bold',
    letterSpacing: 0.8,
    marginBottom:  2,
  },
  tomorrowTitle: { ...T.type.body, fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  tomorrowMeta:  { ...T.type.caption, marginTop: 2 },
});
