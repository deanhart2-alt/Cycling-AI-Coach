import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import { D, DAG } from '@/constants/design';

/**
 * Visual rules:
 *  - ALL non-today day cards → same warm dark filled card (DAG.warmCard)
 *  - Today → pink → orange → yellow gradient card (LinearGradient)
 *  - Completed → same warm dark card + white ✓  (no green)
 *  - No zone-colour differentiation between card types
 */

const DAY_SHORT   = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getMondayOfWeek(d: Date): Date {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  const day = r.getDay();
  r.setDate(r.getDate() - (day === 0 ? 6 : day - 1));
  return r;
}

function typeLabel(type: string): string {
  const map: Record<string, string> = {
    endurance: 'Endurance', tempo: 'Tempo', threshold: 'Threshold',
    vo2max: 'VO2max', recovery: 'Recovery', rest: 'Rest day',
  };
  return map[type] ?? type;
}

function formatDuration(mins: number): string {
  if (mins === 0) return 'Rest';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}min`;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}

export default function PlannerScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { getWorkoutForDate, isRideCompleted } = useApp();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().split('T')[0];

  const dow = today.getDay();
  const nextWeekUnlocked = dow >= 4 || dow === 0;

  const thisMonday = getMondayOfWeek(today);
  const nextMonday = new Date(thisMonday);
  nextMonday.setDate(thisMonday.getDate() + 7);

  const thisWeekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(thisMonday);
    d.setDate(thisMonday.getDate() + i);
    return d;
  });
  const nextWeekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(nextMonday);
    d.setDate(nextMonday.getDate() + i);
    return d;
  });

  const s = makeStyles(c, insets);

  function renderDay(date: Date, locked: boolean) {
    const dateStr = date.toISOString().split('T')[0];
    const isToday = dateStr === todayStr;
    const workout = getWorkoutForDate(dateStr);
    const done    = workout ? isRideCompleted(workout.id) : false;
    const type    = workout?.type ?? 'rest';
    const isRest  = type === 'rest';

    // ── Locked card ────────────────────────────────────────────────────────
    if (locked) {
      return (
        <View key={dateStr} style={s.lockedCard}>
          <View style={s.warmCardLeft}>
            <Text style={s.warmDayName}>{DAY_SHORT[date.getDay()]}</Text>
            <Text style={s.warmDayDate}>{date.getDate()}</Text>
            <Text style={s.warmDayMonth}>{MONTH_SHORT[date.getMonth()]}</Text>
          </View>
          <View style={s.lockedRight}>
            <Feather name="lock" size={14} color="rgba(255,255,255,0.3)" />
            <Text style={s.lockedText}>Unlocks Thursday</Text>
          </View>
        </View>
      );
    }

    // ── TODAY — gradient hero card ─────────────────────────────────────────
    if (isToday) {
      return (
        <TouchableOpacity
          key={dateStr}
          onPress={() => {
            if (!isRest) router.push('/todays-ride');
          }}
          activeOpacity={isRest ? 1 : 0.88}
        >
          <LinearGradient
            colors={DAG.gradient}
            start={DAG.start}
            end={DAG.end}
            style={s.todayCard}
          >
            {/* TODAY label */}
            <View style={s.todayLabelRow}>
              <View style={s.todayPill}>
                <Text style={s.todayPillText}>TODAY</Text>
              </View>
              {done && (
                <View style={s.todayDoneChip}>
                  <Feather name="check" size={13} color="#FFFFFF" />
                  <Text style={s.todayDoneText}>Complete</Text>
                </View>
              )}
            </View>

            {/* Date + workout */}
            <View style={s.todayBody}>
              <View style={s.todayDateCol}>
                <Text style={s.todayDayName}>{DAY_SHORT[date.getDay()]}</Text>
                <Text style={s.todayDayDate}>{date.getDate()}</Text>
                <Text style={s.todayDayMonth}>{MONTH_SHORT[date.getMonth()]}</Text>
              </View>
              <View style={s.todayWorkoutCol}>
                <Text style={s.todayTypeLabel}>{typeLabel(type)}</Text>
                {workout && !isRest && (
                  <>
                    <Text style={s.todayWorkoutName} numberOfLines={1}>{workout.title}</Text>
                    <Text style={s.todayMeta}>
                      {formatDuration(workout.durationMins)}  ·  {workout.tss} load
                    </Text>
                  </>
                )}
                {isRest && (
                  <Text style={s.todayMeta}>Recovery — no ride today</Text>
                )}
              </View>
              {!isRest && !done && (
                <View style={s.todayPlayBtn}>
                  <Feather name="play" size={16} color="#FFFFFF" />
                </View>
              )}
            </View>
          </LinearGradient>
        </TouchableOpacity>
      );
    }

    // ── All other days — warm dark filled card ─────────────────────────────
    return (
      <TouchableOpacity
        key={dateStr}
        style={s.warmCard}
        onPress={() => {
          if (isRest) return;
          router.push(`/workout-details?date=${dateStr}`);
        }}
        activeOpacity={isRest ? 1 : 0.8}
      >
        {/* Date column */}
        <View style={s.warmCardLeft}>
          <Text style={s.warmDayName}>{DAY_SHORT[date.getDay()]}</Text>
          <Text style={s.warmDayDate}>{date.getDate()}</Text>
          <Text style={s.warmDayMonth}>{MONTH_SHORT[date.getMonth()]}</Text>
        </View>

        {/* Workout info */}
        <View style={s.warmCardMiddle}>
          <Text style={s.warmTypeLabel}>{typeLabel(type)}</Text>
          {workout && !isRest && (
            <>
              <Text style={s.warmWorkoutName} numberOfLines={1}>{workout.title}</Text>
              <Text style={s.warmMeta}>
                {formatDuration(workout.durationMins)}  ·  {workout.tss} load
              </Text>
            </>
          )}
        </View>

        {/* Status icon */}
        <View style={s.warmCardRight}>
          {done ? (
            <View style={s.whiteCheckBox}>
              <Feather name="check" size={13} color="#FFFFFF" />
            </View>
          ) : isRest ? (
            <Feather name="moon" size={16} color="rgba(255,255,255,0.3)" />
          ) : (
            <Feather name="chevron-right" size={17} color="rgba(255,165,0,0.6)" />
          )}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* Title */}
      <View style={s.titleRow}>
        <Text style={s.screenTitle}>Your </Text>
        <Text style={s.screenTitle}>Week</Text>
      </View>

      <Text style={s.weekLabel}>THIS WEEK</Text>
      {thisWeekDays.map(d => renderDay(d, false))}

      <View style={s.weekDivider}>
        <Text style={s.weekLabel}>NEXT WEEK</Text>
        {!nextWeekUnlocked && <Text style={s.lockHint}>Unlocks Thursday</Text>}
      </View>
      {nextWeekDays.map(d => renderDay(d, !nextWeekUnlocked))}

      <View style={{ height: 20 }} />
    </ScrollView>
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

    titleRow: { flexDirection: 'row', marginBottom: 28 },
    screenTitle: { fontSize: 28, fontWeight: '700' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold' },
    // "Week" accent uses white — orange is a surface colour, not text

    weekLabel: { ...D.sectionLabel, color: 'rgba(255,255,255,0.45)' },
    weekDivider: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      marginTop: 20, marginBottom: 0,
    },
    lockHint: { fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_400Regular' },

    // ── TODAY — gradient card ────────────────────────────────────────────
    todayCard: {
      borderRadius: D.radius.xl,
      padding: D.cardPad,
      marginBottom: 10,
    },
    todayLabelRow: {
      flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14,
    },
    // TODAY pill = yellow (Yellow = Status rule)
    todayPill: {
      backgroundColor: DAG.yellow,
      borderRadius: D.radius.full,
      paddingHorizontal: 12, paddingVertical: 4,
    },
    todayPillText: {
      fontSize: 11, fontWeight: '800' as const, color: DAG.black,
      fontFamily: 'Inter_700Bold', letterSpacing: 2,
    },
    todayDoneChip: {
      flexDirection: 'row', alignItems: 'center', gap: 4,
      backgroundColor: 'rgba(255,255,255,0.2)',
      borderRadius: D.radius.full, paddingHorizontal: 10, paddingVertical: 4,
    },
    todayDoneText: { fontSize: 12, color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontWeight: '600' as const },
    todayBody: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    todayDateCol: { alignItems: 'center', width: 44 },
    todayDayName: { fontSize: 11, fontWeight: '700' as const, color: 'rgba(255,255,255,0.75)', fontFamily: 'Inter_700Bold', letterSpacing: 0.5 },
    todayDayDate: { fontSize: 26, fontWeight: '800' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold' },
    todayDayMonth: { fontSize: 11, color: 'rgba(255,255,255,0.75)', fontFamily: 'Inter_500Medium' },
    todayWorkoutCol: { flex: 1 },
    todayTypeLabel: { fontSize: 12, fontWeight: '700' as const, color: 'rgba(255,255,255,0.8)', fontFamily: 'Inter_700Bold', letterSpacing: 0.5, marginBottom: 2 },
    todayWorkoutName: { fontSize: 17, fontWeight: '700' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold', marginBottom: 3 },
    todayMeta: { fontSize: 13, color: 'rgba(255,255,255,0.75)', fontFamily: 'Inter_500Medium' },
    todayPlayBtn: {
      width: 38, height: 38, borderRadius: 19,
      backgroundColor: 'rgba(255,255,255,0.25)',
      alignItems: 'center', justifyContent: 'center',
    },

    // ── Warm dark card (all other days) ──────────────────────────────────
    // Orange surface card — standard for 90% of cards
    warmCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: DAG.orangeCard,
      borderRadius: D.radius.lg,
      paddingVertical: 16,
      paddingHorizontal: 16,
      marginBottom: 8,
    },
    warmCardLeft: { width: 48, marginRight: 14, alignItems: 'center' },
    // White text on orange surface (White = Text rule)
    warmDayName:  { fontSize: 10, fontWeight: '700' as const, color: 'rgba(255,255,255,0.5)', fontFamily: 'Inter_700Bold', letterSpacing: 0.6 },
    warmDayDate:  { fontSize: 20, fontWeight: '700' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold', marginTop: 1 },
    warmDayMonth: { fontSize: 10, color: 'rgba(255,255,255,0.4)', fontFamily: 'Inter_500Medium', marginTop: 1 },
    warmCardMiddle: { flex: 1 },
    warmTypeLabel: { fontSize: 12, fontWeight: '700' as const, color: 'rgba(255,255,255,0.55)', fontFamily: 'Inter_700Bold', letterSpacing: 0.3, marginBottom: 2 },
    warmWorkoutName: { fontSize: 15, fontWeight: '600' as const, color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', marginBottom: 2 },
    warmMeta: { fontSize: 12, color: 'rgba(255,255,255,0.45)', fontFamily: 'Inter_400Regular' },
    warmCardRight: { marginLeft: 10 },

    // ── White check box (completed) ───────────────────────────────────────
    whiteCheckBox: {
      width: 28, height: 28, borderRadius: 14,
      backgroundColor: 'rgba(255,255,255,0.15)',
      alignItems: 'center', justifyContent: 'center',
    },

    // ── Locked card ───────────────────────────────────────────────────────
    lockedCard: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: DAG.orangeCard,
      borderRadius: D.radius.lg,
      paddingVertical: 16, paddingHorizontal: 16,
      marginBottom: 8, opacity: 0.4,
    },
    lockedRight: {
      flex: 1, flexDirection: 'row', alignItems: 'center',
      justifyContent: 'flex-end', gap: 6,
    },
    lockedText: { fontSize: 12, color: 'rgba(255,255,255,0.5)', fontFamily: 'Inter_400Regular' },
  });
}
