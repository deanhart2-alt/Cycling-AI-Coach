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
  HeroCard, SectionHeader, StatusBadge,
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

// ── Zone colour map — Coggan spectrum ─────────────────────────────────────────
// These are data-visualisation accent colours, not brand UI colours.
const ZONE_COLORS: Record<string, string> = {
  recovery:  '#4ADE80',   // green   — Z1 active recovery
  endurance: '#60A5FA',   // blue    — Z2 aerobic base
  tempo:     '#FBBF24',   // amber   — Z3 tempo
  threshold: '#FB923C',   // orange  — Z4 threshold
  vo2max:    '#F87171',   // coral   — Z5+ VO2max
  rest:      '#6B7280',   // slate   — rest day
};

function zoneColor(type?: string): string {
  return ZONE_COLORS[type ?? 'rest'] ?? ZONE_COLORS.rest;
}

/** Convert a 6-digit hex colour to an rgba() string. */
function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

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

function WorkoutInfo({ workout, color }: { workout: Workout | null; color: string }) {
  if (!workout || workout.type === 'rest') {
    return (
      <View style={s.workoutInfo}>
        <Text style={[s.typeLabel, { color }]}>REST</Text>
        <Text style={s.workoutTitle}>Rest Day</Text>
        <Text style={s.meta}>Recovery</Text>
      </View>
    );
  }

  return (
    <View style={s.workoutInfo}>
      <Text style={[s.typeLabel, { color }]}>{typeLabel(workout.type)}</Text>
      <Text style={s.workoutTitle}>{workout.title}</Text>
      <Text style={s.meta}>
        {formatDuration(workout.durationMins)} · TSS {workout.tss}
      </Text>
    </View>
  );
}

/**
 * DayCard — renders differently depending on whether the day is today.
 *
 * Today:    HeroCard (pink→orange→yellow gradient) — screen's single hero element.
 *           A small zone-colour pill in the header makes the workout type obvious.
 *
 * Other:    Custom two-layer card — outer shell carries the shadow, inner layer
 *           clips a flush left accent strip and holds the tinted background.
 *           overflow:hidden lives on the inner layer so the shadow is not clipped.
 */
function DayCard({
  day, locked, onPress,
}: {
  day: DayEntry;
  locked?: boolean;
  onPress?: () => void;
}) {
  const workout = day.workout;
  const isRest  = !workout || workout.type === 'rest';
  const color   = zoneColor(workout?.type);

  const rightIcon = (() => {
    if (locked)       return <Feather name="lock"          size={14} color={T.colors.textDim} />;
    if (day.isDone)   return <Feather name="check"         size={16} color={T.colors.white}   />;
    if (!isRest)      return <Feather name="chevron-right" size={16} color={T.colors.textDim} />;
    return <Feather name="moon" size={14} color={T.colors.textDim} />;
  })();

  // ── Today — HeroCard (gradient) + zone pill in header ──────────────────────
  if (day.isToday) {
    const row = (
      <View style={s.dayRow}>
        <DateColumn date={day.date} />
        <WorkoutInfo workout={workout} color={T.colors.white} />
        <View style={s.rightSlot}>{rightIcon}</View>
      </View>
    );

    return (
      <HeroCard
        onPress={onPress}
        muted={day.isDone || isRest}
        style={isRest ? undefined : { borderWidth: 3, borderColor: hexToRgba(color, 0.88) }}
      >
        {/* Header: TODAY badge · zone pill · action icon */}
        <View style={s.todayHeader}>
          <StatusBadge label="TODAY" />
          {/* Zone-type pill — makes the workout category obvious at a glance */}
          {!isRest && (
            <View style={[s.zonePill, { backgroundColor: hexToRgba(color, 0.28), borderColor: hexToRgba(color, 0.55) }]}>
              <View style={[s.zonePillDot, { backgroundColor: color }]} />
              <Text style={[s.zonePillText, { color: T.colors.white }]}>
                {(workout?.type ?? 'rest').toUpperCase()}
              </Text>
            </View>
          )}
          <View style={{ flex: 1 }} />
          {day.isDone
            ? <Feather name="check" size={16} color={T.colors.white} />
            : !isRest
              ? <Feather name="play"  size={16} color="rgba(255,255,255,0.8)" />
              : null
          }
        </View>
        {row}
      </HeroCard>
    );
  }

  // ── Other days — custom two-layer card ─────────────────────────────────────
  // Outer shell: shadow (cannot combine with overflow:hidden on iOS).
  // Inner layer: overflow:hidden clips the flush left accent strip.

  const cardShell = [
    s.dayCardShell,
    {
      shadowColor:   color,
      shadowOpacity: locked ? 0 : 0.38,
    },
    locked && s.lockedCard,
  ];

  const cardInner = [
    s.dayCardInner,
    {
      backgroundColor: hexToRgba(color, 0.16),
      borderColor:     hexToRgba(color, 0.52),
    },
  ];

  const content = (
    <>
      {/* Flush left accent strip — full card height, zone colour */}
      <View style={[s.accentStrip, { backgroundColor: color }]} />
      {/* Content */}
      <View style={s.dayContent}>
        <DateColumn date={day.date} />
        <WorkoutInfo workout={workout} color={color} />
        <View style={s.rightSlot}>{rightIcon}</View>
      </View>
    </>
  );

  // Tappable non-rest, non-locked days get a TouchableOpacity wrapper
  if (!locked && !isRest && onPress) {
    return (
      <View style={cardShell}>
        <TouchableOpacity
          style={cardInner}
          onPress={onPress}
          activeOpacity={0.75}
        >
          {content}
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={cardShell}>
      <View style={cardInner}>
        {content}
      </View>
    </View>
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
  content: { paddingHorizontal: T.space.md },

  screenTitle: {
    ...T.type.hero,
    marginBottom: T.space.xl,
  },

  weekBlock: { marginBottom: T.space.xl },
  weekLabel: { marginBottom: T.space.sm },

  // ── Today header (inside HeroCard) ─────────────────────────────────────────
  todayHeader: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            T.space.sm,
    marginBottom:   T.space.md,
  },
  // Zone-type pill inside the today hero header
  zonePill: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               T.space.xs,
    paddingHorizontal: T.space.sm,
    paddingVertical:   3,
    borderRadius:      T.radius.full,
    borderWidth:       1,
  },
  zonePillDot: {
    width:        5,
    height:       5,
    borderRadius: 3,
  },
  zonePillText: {
    fontSize:      9,
    fontWeight:    '700' as const,
    fontFamily:    'Inter_700Bold',
    letterSpacing: 0.7,
  },

  // ── Day row (shared by today and other-day inner content) ──────────────────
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

  // ── Workout info (inside the day row) ─────────────────────────────────────
  workoutInfo: { flex: 1 },
  // Zone-type label — larger and bolder than before so the category reads immediately
  typeLabel: {
    fontSize:      12,
    fontWeight:    '700' as const,
    fontFamily:    'Inter_700Bold',
    letterSpacing: 0.8,
    marginBottom:  3,
    // color applied inline from zoneColor()
  },
  workoutTitle: {
    ...T.type.body,
    fontSize:   15,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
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

  // ── Custom non-today card — two-layer architecture ─────────────────────────
  //
  //   dayCardShell   → carries shadow; NO overflow:hidden (iOS clips shadow otherwise)
  //   dayCardInner   → overflow:hidden so the flush accent strip is clipped to rounded corners
  //   accentStrip    → flush left, full height, zone colour
  //   dayContent     → padding + row of date / info / icon
  //
  dayCardShell: {
    borderRadius:   T.radius.lg,
    marginBottom:   T.space.sm,
    shadowOffset:   { width: 0, height: 6 },
    shadowRadius:   18,
    elevation:      8,
    // shadowColor and shadowOpacity applied inline per zone
  },
  dayCardInner: {
    flexDirection: 'row',
    borderRadius:  T.radius.lg,
    overflow:      'hidden',
    borderWidth:   1,
    // backgroundColor and borderColor applied inline per zone
  },
  // Flush left accent strip — 8 px wide, full card height, zone colour
  accentStrip: {
    width: 8,
    // backgroundColor applied inline
  },
  dayContent: {
    flex:              1,
    flexDirection:     'row',
    alignItems:        'center',
    gap:               T.space.md,
    paddingVertical:   T.space.md,
    paddingHorizontal: T.space.md,
  },

  // Locked card — dim without removing colour hints
  lockedCard: { opacity: 0.45 },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
    gap:        T.space.sm,
  },
  emptyTitle: { ...T.type.heading, marginTop: T.space.sm },
  emptySub:   { ...T.type.caption, textAlign: 'center', maxWidth: 260 },
});
