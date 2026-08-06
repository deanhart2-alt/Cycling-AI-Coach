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
import {
  WorkoutCard, SectionHeader, StatTile, formatDuration,
} from '@/components/dag';

// ── Hardcoded brand values — no token dependency ───────────────────────────────
const BG      = '#000000';  // page background — solid black
const ORANGE  = '#FF7A00';  // Base Power tile
const PINK    = '#FF00A8';  // interactive / pink accent
const YELLOW  = '#FFD400';  // status accent
const CARD_BG = '#111111';  // How Are You Feeling card
const WHITE   = '#FFFFFF';

// Zone colour map for Tomorrow card accent bar
const ZONE_COLORS: Record<string, string> = {
  endurance:  '#3B82F6',
  tempo:      '#F59E0B',
  threshold:  '#EF4444',
  vo2max:     '#A855F7',
  recovery:   '#22C55E',
  rest:       '#6B7280',
};

// ── Types ─────────────────────────────────────────────────────────────────────

type CheckinKey = 'great' | 'good' | 'tired' | 'not_feeling';

const CHECKIN_OPTIONS: { key: CheckinKey; label: string; color: string }[] = [
  { key: 'great',       label: 'Ready to push',  color: PINK   },
  { key: 'good',        label: 'Feeling good',    color: ORANGE },
  { key: 'tired',       label: 'A bit tired',     color: YELLOW },
  { key: 'not_feeling', label: 'Need easy day',   color: '#666666' },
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
  // C-3: destructure user so check-in keys can be user-scoped
  const { profile, user, getWorkoutForDate, isRideCompleted } = useApp();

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

  // C-3: user-scoped check-in key — prevents two accounts on the same device
  // from reading / overwriting each other's daily wellbeing log.
  const checkinKey = `checkin-${user?.id ?? 'guest'}-${todayStr}`;

  useEffect(() => {
    AsyncStorage.getItem(checkinKey)
      .then(v => {
        setCheckin((v as CheckinKey | null) ?? null);
        setCheckinLoaded(true);
      })
      .catch(err => {
        console.error('[DAG] checkin load error:', err);
        setCheckinLoaded(true); // don't leave spinner stuck
      });
  }, [checkinKey]);

  async function handleCheckin(key: CheckinKey) {
    setCheckin(key);
    await AsyncStorage.setItem(checkinKey, key).catch(
      err => console.error('[DAG] checkin save error:', err)
    );
  }

  async function clearCheckin() {
    setCheckin(null);
    await AsyncStorage.removeItem(checkinKey).catch(
      err => console.error('[DAG] checkin clear error:', err)
    );
  }

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: BG, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={ORANGE} />
      </View>
    );
  }

  const selectedOption = CHECKIN_OPTIONS.find(o => o.key === checkin);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: BG }}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 96 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>
            {greeting()}
          </Text>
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

      {/* ── Today's Ride ────────────────────────────────────────────────── */}
      <SectionHeader label="TODAY'S RIDE" style={s.sectionGap} />
      <WorkoutCard
        workout={todayWorkout ?? null}
        isToday
        isDone={todayDone}
        onPress={() => router.push('/todays-ride')}
      />

      {/* ── How Are You Feeling? ────────────────────────────────────────── */}
      <SectionHeader label="HOW ARE YOU FEELING?" style={s.sectionGap} />
      {/* backgroundColor: #111111 — black card, no red, no rgba overlay */}
      <View style={s.checkinCard}>
        {!checkinLoaded ? (
          <ActivityIndicator color={ORANGE} />
        ) : checkin && selectedOption ? (
          <View style={s.checkinDone}>
            <View style={[s.dot, { backgroundColor: selectedOption.color }]} />
            <Text style={s.checkinDoneLabel}>{selectedOption.label}</Text>
            <TouchableOpacity onPress={clearCheckin}>
              <Text style={s.changeLink}>Change</Text>
            </TouchableOpacity>
          </View>
        ) : (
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
                <Feather name="chevron-right" size={14} color="rgba(255,255,255,0.35)" />
              </TouchableOpacity>
            ))}
          </>
        )}
      </View>

      {/* ── Tomorrow ───────────────────────────────────────────────────── */}
      {tomorrowWorkout && (
        <>
          <SectionHeader label="TOMORROW" style={s.sectionGap} />
          <TouchableOpacity
            onPress={() => router.push('/planner')}
            activeOpacity={0.8}
            style={s.tomorrowCard}
          >
            <View style={s.tomorrowInner}>
              <View style={[s.accentBar, { backgroundColor: ZONE_COLORS[tomorrowWorkout.type] ?? ORANGE }]} />
              <View style={s.tomorrowInfo}>
                <Text style={s.tomorrowType}>
                  {tomorrowWorkout.type.toUpperCase()}
                </Text>
                <Text style={s.tomorrowTitle}>{tomorrowWorkout.title}</Text>
                <Text style={s.tomorrowMeta}>
                  {formatDuration(tomorrowWorkout.durationMins)} · TSS {tomorrowWorkout.tss}
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color="rgba(255,255,255,0.35)" />
            </View>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  content: { paddingHorizontal: 20 },

  // Header
  header: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
    marginBottom:   32,
  },
  greeting: {
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.55)',
    lineHeight: 16,
  },
  name: {
    fontSize:   28,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      WHITE,
    lineHeight: 34,
  },

  // Base Power tile — solid #FF7A00, hardcoded
  ftpTile: {
    flex:            undefined,
    minWidth:        72,
    maxWidth:        80,
    backgroundColor: '#FF7A00',
  },

  // Section spacing — aligned to D.sectionGap (28)
  sectionGap: { marginTop: 28, marginBottom: 8 },

  // How Are You Feeling card — #111111, no rgba, no red
  checkinCard: {
    backgroundColor: '#111111',
    borderRadius:    20,
    padding:         16,
    marginBottom:    8,
  },
  checkinPrompt: {
    fontSize:          12,
    fontFamily:        'Inter_400Regular',
    color:             'rgba(255,255,255,0.55)',
    marginBottom:      8,
    paddingHorizontal: 4,
    lineHeight:        16,
  },
  checkinRow: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               12,
    paddingVertical:   16,
    paddingHorizontal: 4,
  },
  checkinDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  dot: {
    width: 10, height: 10, borderRadius: 5,
  },
  checkinLabel: {
    flex:       1,
    fontSize:   15,
    fontFamily: 'Inter_400Regular',
    color:      WHITE,
    lineHeight: 22,
  },
  checkinDone: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               10,
    paddingVertical:   4,
    paddingHorizontal: 4,
  },
  checkinDoneLabel: {
    flex:       1,
    fontSize:   15,
    fontFamily: 'Inter_400Regular',
    color:      WHITE,
    lineHeight: 22,
  },
  changeLink: {
    fontSize:   12,
    fontFamily: 'Inter_600SemiBold',
    color:      PINK,
    lineHeight: 16,
  },

  // Tomorrow card — #111111
  tomorrowCard: {
    backgroundColor: '#111111',
    borderRadius:    20,
    marginBottom:    8,
    overflow:        'hidden',
  },
  tomorrowInner: {
    flexDirection: 'row',
    alignItems:    'center',
    padding:       16,
    gap:           16,
  },
  accentBar: {
    width:        3,
    alignSelf:    'stretch',
    borderRadius: 2,
    // colour applied inline from tomorrowWorkout.type
  },
  tomorrowInfo: { flex: 1 },
  tomorrowType: {
    fontSize:      10,
    fontFamily:    'Inter_700Bold',
    fontWeight:    '700' as const,
    letterSpacing: 0.8,
    color:         'rgba(255,255,255,0.55)',
    marginBottom:  2,
  },
  tomorrowTitle: {
    fontSize:   15,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
    color:      WHITE,
    lineHeight: 22,
  },
  tomorrowMeta: {
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.55)',
    marginTop:  2,
    lineHeight: 16,
  },
});
