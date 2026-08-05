import React, { useMemo } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import {
  useFonts,
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
} from '@expo-google-fonts/inter';

import { useApp } from '@/context/AppContext';
import type { Workout } from '@/context/AppContext';
import { T } from '@/constants/theme';
import {
  HeroCard, StandardCard, SectionHeader, StatusBadge,
  typeLabel, formatDuration,
} from '@/components/dag';

// ── Types ─────────────────────────────────────────────────────────────────────

interface DayEntry {
  date:    Date;
  dateStr: string;
  workout: Workout | null;
  isToday: boolean;
  isDone:  boolean;
}

interface WeekData {
  label:  string;
  days:   DayEntry[];
  locked: boolean;
}

const DAY_NAMES  = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTH_ABBR = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// ── Sub-components ────────────────────────────────────────────────────────────

function DateColumn({ date }: { date: Date }) {
  return (
    <View style={s.dateCol}>
      <Text style={s.dayName}>{DAY_NAMES[date.getDay()]}</Text>
      <Text style={s.dateNum}>{date.getDate()}</Text>
      <Text style={s.monthStr}>{MONTH_ABBR[date.getMonth()]}</Text>
    </View>
  );
}

function WorkoutInfo({ workout }: { workout: Workout | null }) {
  if (!workout || workout.type === 'rest') {
    return (
      <View style={s.workoutInfo}>
        <Text style={s.typeLabel}>REST</Text>
        <Text style={s.workoutTitle}>Rest Day</Text>
        <Text style={s.meta}>Recovery</Text>
      </View>
    );
  }

  return (
    <View style={s.workoutInfo}>
      <Text style={s.typeLabel}>{typeLabel(workout.type)}</Text>
      <Text style={s.workoutTitle}>{workout.title}</Text>
      <Text style={s.meta}>
        {formatDuration(workout.durationMins)} · TSS {workout.tss}
      </Text>
    </View>
  );
}

function DayCard({
  day, locked, onPress,
}: {
  day: DayEntry;
  locked?: boolean;
  onPress?: () => void;
}) {
  const workout = day.workout;
  const isRest  = !workout || workout.type === 'rest';

  const rightIcon = (() => {
    if (locked)       return <Feather name="lock"         size={14} color={T.colors.textDim}  />;
    if (day.isDone)   return <Feather name="check"        size={16} color={T.colors.white}    />;
    if (!isRest)      return <Feather name="chevron-right" size={16} color={T.colors.textDim} />;
    return <Feather name="moon" size={14} color={T.colors.textDim} />;
  })();

  const inner = (
    <View style={s.dayRow}>
      <DateColumn date={day.date} />
      <WorkoutInfo workout={workout} />
      <View style={s.rightSlot}>{rightIcon}</View>
    </View>
  );

  // Today always gets the one HeroCard on this screen
  if (day.isToday) {
    return (
      <HeroCard onPress={onPress} muted={day.isDone || isRest}>
        <View style={s.todayHeader}>
          <StatusBadge label="TODAY" />
          {day.isDone
            ? <Feather name="check" size={16} color={T.colors.white} />
            : !isRest
              ? <Feather name="play"  size={16} color="rgba(255,255,255,0.8)" />
              : null
          }
        </View>
        {inner}
      </HeroCard>
    );
  }

  return (
    <StandardCard
      onPress={!locked && !isRest ? onPress : undefined}
      style={locked ? s.lockedCard : undefined}
    >
      {inner}
    </StandardCard>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function PlannerScreen() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
  });
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const { workouts, getWorkoutForDate, isRideCompleted } = useApp();

  const todayStr = new Date().toISOString().split('T')[0];

  const weeks = useMemo<WeekData[]>(() => {
    const today = new Date();
    const dow   = today.getDay();
    // Monday of this week
    const thisMonday = new Date(today);
    thisMonday.setDate(today.getDate() + (dow === 0 ? -6 : 1 - dow));
    thisMonday.setHours(0, 0, 0, 0);

    return [0, 1].map(wk => ({
      label:  wk === 0 ? 'THIS WEEK' : 'NEXT WEEK',
      locked: wk > 0,
      days: Array.from({ length: 7 }, (_, i) => {
        const d = new Date(thisMonday);
        d.setDate(thisMonday.getDate() + wk * 7 + i);
        const dateStr = d.toISOString().split('T')[0];
        const workout = getWorkoutForDate(dateStr) ?? null;
        const isDone  = workout ? isRideCompleted(workout.id) : false;
        return { date: d, dateStr, workout, isToday: dateStr === todayStr, isDone };
      }),
    }));
  }, [workouts, todayStr]);

  if (!fontsLoaded) return null;

  return (
    <ScrollView
      style={[s.root, { backgroundColor: T.colors.background }]}
      contentContainerStyle={[
        s.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Screen title */}
      <Text style={s.screenTitle}>Training Week</Text>

      {weeks.map(week => (
        <View key={week.label} style={s.weekBlock}>
          <SectionHeader label={week.label} style={s.weekLabel} />
          {week.days.map(day => (
            <DayCard
              key={day.dateStr}
              day={day}
              locked={week.locked}
              onPress={day.isToday ? () => router.push('/todays-ride') : undefined}
            />
          ))}
        </View>
      ))}

      {!workouts?.length && (
        <View style={s.emptyState}>
          <Feather name="calendar" size={36} color={T.colors.textDim} />
          <Text style={s.emptyTitle}>No plan yet</Text>
          <Text style={s.emptySub}>Complete onboarding to generate your training plan.</Text>
        </View>
      )}
    </ScrollView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root:    { flex: 1 },
  content: { paddingHorizontal: 20 },

  screenTitle: {
    ...T.type.hero,
    fontSize:     28,
    marginBottom: 28,
  },

  weekBlock: { marginBottom: T.space.xl },
  weekLabel: { marginBottom: 10 },

  // Today hero header (above the day row inside HeroCard)
  todayHeader: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginBottom:   T.space.md,
  },

  // Day row — shared by all card types
  dayRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           T.space.md,
  },
  dateCol: {
    width:      44,
    alignItems: 'center',
  },
  dayName: {
    ...T.type.caption,
    fontSize:      9,
    letterSpacing: 0.8,
    color:         T.colors.textDim,
  },
  dateNum: {
    ...T.type.heading,
    fontSize: 22,
  },
  monthStr: {
    ...T.type.caption,
    fontSize: 9,
    color:    T.colors.textDim,
  },
  workoutInfo: { flex: 1 },
  typeLabel: {
    ...T.type.caption,
    fontSize:      10,
    letterSpacing: 0.6,
    color:         T.colors.textMuted,
    marginBottom:  2,
  },
  workoutTitle: {
    ...T.type.body,
    fontSize:   15,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
  },
  meta: {
    ...T.type.caption,
    fontSize:  11,
    marginTop: 2,
  },
  rightSlot: {
    width:      24,
    alignItems: 'center',
  },

  // Locked card
  lockedCard: { opacity: 0.4 },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
    gap:        T.space.sm,
  },
  emptyTitle: { ...T.type.heading, marginTop: T.space.sm },
  emptySub:   { ...T.type.caption, textAlign: 'center', maxWidth: 260 },
});
