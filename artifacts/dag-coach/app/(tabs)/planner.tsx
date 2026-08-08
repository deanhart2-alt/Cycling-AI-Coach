/**
 * Planner screen — approved design (August 2026)
 *
 * Normal day cards  →  pure black (#0A0A0A) + 1px white border + white text
 * TODAY card        →  full DAG gradient (pink → orange → yellow) via HeroCard
 * Zone colours are NOT used on planner cards (they remain in colors.ts for other screens).
 */
import React, { useMemo } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator,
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
import { LinearGradient } from 'expo-linear-gradient';
import { SectionHeader, typeLabel, formatDuration } from '@/components/dag';

// ── Constants ─────────────────────────────────────────────────────────────────

const DAY_NAMES  = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTH_ABBR = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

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

// ── Sub-components ────────────────────────────────────────────────────────────

/** Left date column — day name / number / month */
function DateColumn({ date, onGradient = false }: { date: Date; onGradient?: boolean }) {
  const muted = onGradient ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.50)';
  return (
    <View style={s.dateCol}>
      <Text style={[s.dayName,  { color: muted }]}>{DAY_NAMES[date.getDay()]}</Text>
      <Text style={s.dateNum}>{date.getDate()}</Text>
      <Text style={[s.monthStr, { color: muted }]}>{MONTH_ABBR[date.getMonth()]}</Text>
    </View>
  );
}

/** 1px vertical separator between the date column and workout content */
function VertDivider({ onGradient = false }: { onGradient?: boolean }) {
  return (
    <View style={[
      s.vertDivider,
      { backgroundColor: onGradient ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.18)' },
    ]} />
  );
}

/** Workout type + title + meta block */
function WorkoutContent({
  workout,
  metaOpacity = 0.48,
}: {
  workout:     Workout | null;
  metaOpacity?: number;
}) {
  const isRest = !workout || workout.type === 'rest';

  return (
    <View style={s.workoutContent}>
      {/* ● TYPE LABEL */}
      <View style={s.typeRow}>
        <View style={s.typeDot} />
        <Text style={s.typeLabelText}>
          {typeLabel(workout?.type ?? 'rest')}
        </Text>
      </View>

      {/* Workout title */}
      <Text style={s.workoutTitle}>
        {isRest ? 'Rest Day' : workout!.title}
      </Text>

      {/* Duration · TSS  or  Recovery */}
      <Text style={[s.metaText, { color: `rgba(255,255,255,${metaOpacity})` }]}>
        {isRest
          ? 'Recovery'
          : `${formatDuration(workout!.durationMins)} · TSS ${workout!.tss}`
        }
      </Text>
    </View>
  );
}

// ── DayCard ───────────────────────────────────────────────────────────────────

function DayCard({
  day,
  locked,
  onPress,
}: {
  day:     DayEntry;
  locked?: boolean;
  onPress?: () => void;
}) {
  const workout = day.workout;
  const isRest  = !workout || workout.type === 'rest';

  // Right-side icon
  const rightIcon = (() => {
    if (locked)     return <Feather name="lock"          size={14} color="rgba(255,255,255,0.40)" />;
    if (day.isDone) return <Feather name="check-circle"  size={16} color={T.colors.white} />;
    if (isRest)     return <Feather name="moon"          size={14} color={T.colors.white} />;
    return           <Feather name="chevron-right"       size={16} color="rgba(255,255,255,0.55)" />;
  })();

  // ── TODAY  ─────────────────────────────────────────────────────────────────
  // Matches the WorkoutCard pattern exactly: NO wrapper View around LinearGradient.
  // An outer wrapper View creates an intermediate RNW stacking layer that
  // intercepts backgroundImage rendering and makes the gradient appear dark.
  // Pattern: cardWrapper (marginBottom only) → LinearGradient (gradient IS the card).
  //
  // Colors are inlined — no const indirection — to guarantee exact values reach the component.
  if (day.isToday) {
    const gradientContent = (
      <>
        {/* TODAY pill — opaque white background, dark text */}
        <View style={s.todayBadgeRow}>
          <View style={s.todayBadge}>
            <Text style={s.todayBadgeText}>TODAY</Text>
          </View>
        </View>
        {/* Date + divider + workout */}
        <View style={s.cardRow}>
          <DateColumn date={day.date} onGradient />
          <VertDivider onGradient />
          <WorkoutContent workout={workout} metaOpacity={0.82} />
          <View style={s.rightSlot}>{rightIcon}</View>
        </View>
      </>
    );

    // Tappable today (non-rest workout): TouchableOpacity → LinearGradient
    if (!isRest && onPress) {
      return (
        <TouchableOpacity onPress={onPress} activeOpacity={0.92} style={s.cardWrapper}>
          <LinearGradient
            colors={['#FF007A', '#FF174D', '#FF6A00', '#FFD400']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={s.todayGradient}
          >
            {gradientContent}
          </LinearGradient>
        </TouchableOpacity>
      );
    }

    // Rest-day today (no press): plain cardWrapper → LinearGradient
    return (
      <View style={s.cardWrapper}>
        <LinearGradient
          colors={['#FF007A', '#FF174D', '#FF6A00', '#FFD400']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={s.todayGradient}
        >
          {gradientContent}
        </LinearGradient>
      </View>
    );
  }

  // ── NORMAL DAY  ────────────────────────────────────────────────────────────
  // Pure black card + 1px white border + white text. No zone colours.
  const card = (
    <View style={[s.dayCard, locked && s.dayCardLocked]}>
      <View style={s.cardRow}>
        <DateColumn date={day.date} />
        <VertDivider />
        <WorkoutContent workout={workout} />
        <View style={s.rightSlot}>{rightIcon}</View>
      </View>
    </View>
  );

  // Tappable: workout days that aren't locked
  if (!locked && !isRest && onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.80}
        style={s.cardWrapper}
      >
        {card}
      </TouchableOpacity>
    );
  }

  return <View style={s.cardWrapper}>{card}</View>;
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function PlannerScreen() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
  });

  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const { workouts, getWorkoutForDate, isRideCompleted, isLoading } = useApp();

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

  if (!fontsLoaded || isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: T.colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={T.colors.orange} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[s.root, { backgroundColor: T.colors.background }]}
      contentContainerStyle={[
        s.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 40 },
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
          <Text style={s.emptySub}>
            Complete onboarding to generate your training plan.
          </Text>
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

  // ── Shared card row layout ─────────────────────────────────────────────────
  // Used inside both normal day cards and HeroCard children.
  cardRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           T.space.md,   // 16px between each section
  },

  // ── Normal day card ────────────────────────────────────────────────────────
  // Hard-coded black + fully opaque white border — NOT theme tokens — so no
  // global theme surface or opacity can alter these specific values.
  cardWrapper: {
    marginBottom: T.space.sm,   // 8px gap between cards
  },
  dayCard: {
    backgroundColor: '#000000',   // hard-coded — do not use T.colors.surface
    borderRadius:    T.radius.lg,
    borderWidth:     2,
    borderColor:     '#FFFFFF',   // hard-coded fully opaque white — NOT rgba
    paddingHorizontal: T.space.md,
    paddingVertical:   T.space.md,
  },
  dayCardLocked: {
    opacity: 0.50,
  },

  // ── Date column ───────────────────────────────────────────────────────────
  dateCol: {
    width:      44,
    alignItems: 'center',
  },
  dayName: {
    fontSize:      10,
    fontFamily:    'Inter_600SemiBold',
    fontWeight:    '600' as const,
    letterSpacing: 0.6,
    // color applied inline
  },
  dateNum: {
    fontSize:   28,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700' as const,
    color:      '#FFFFFF',
    lineHeight: 32,
  },
  monthStr: {
    fontSize:   10,
    fontFamily: 'Inter_400Regular',
    fontWeight: '400' as const,
    // color applied inline
  },

  // ── Vertical divider ──────────────────────────────────────────────────────
  vertDivider: {
    width:      1,
    alignSelf:  'stretch',
    // backgroundColor applied inline
  },

  // ── Workout content ───────────────────────────────────────────────────────
  workoutContent: {
    flex: 1,
  },
  // ● TYPE LABEL row
  typeRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           6,
    marginBottom:  3,
  },
  typeDot: {
    width:           6,
    height:          6,
    borderRadius:    3,
    backgroundColor: '#FFFFFF',   // always white — no zone colours on planner cards
  },
  typeLabelText: {
    fontSize:      10,
    fontFamily:    'Inter_600SemiBold',
    fontWeight:    '600' as const,
    letterSpacing: 1.0,
    color:         '#FFFFFF',
  },
  workoutTitle: {
    fontSize:   17,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700' as const,
    color:      '#FFFFFF',
    marginBottom: 2,
  },
  metaText: {
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    fontWeight: '400' as const,
    // color applied inline
  },

  // ── Right icon slot ───────────────────────────────────────────────────────
  rightSlot: {
    width:      24,
    alignItems: 'center',
  },

  // ── TODAY card ────────────────────────────────────────────────────────────
  // No todayOuter wrapper — LinearGradient sits directly inside cardWrapper
  // (marginBottom only) so no intermediate View can intercept backgroundImage.
  todayGradient: {
    borderRadius:      T.radius.lg,
    paddingHorizontal: T.space.md,
    paddingVertical:   T.space.md,
    overflow:          'hidden' as const,
  },
  todayBadgeRow: {
    flexDirection: 'row',
    marginBottom:  T.space.sm,
  },
  todayBadge: {
    backgroundColor: '#FFFFFF',   // hard-coded opaque white
    borderRadius:    T.radius.full,
    paddingHorizontal: 10,
    paddingVertical:   4,
  },
  todayBadgeText: {
    fontSize:      11,
    fontFamily:    'Inter_700Bold',
    fontWeight:    '700' as const,
    letterSpacing: 0.5,
    color:         '#111111',   // dark text on white pill
  },

  // ── Empty state ───────────────────────────────────────────────────────────
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
    gap:        T.space.sm,
  },
  emptyTitle: { ...T.type.heading, marginTop: T.space.sm },
  emptySub:   { ...T.type.caption, textAlign: 'center', maxWidth: 260 },
});
