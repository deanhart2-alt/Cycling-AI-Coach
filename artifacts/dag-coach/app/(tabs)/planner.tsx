import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import colors from '@/constants/colors';
import { D } from '@/constants/design';

const DAY_SHORT = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getMondayOfWeek(d: Date): Date {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  const day = r.getDay();
  r.setDate(r.getDate() - (day === 0 ? 6 : day - 1));
  return r;
}

function typeColor(type: string): string {
  return (colors.zones as Record<string, string>)[type] ?? colors.zones.rest;
}

function typeLabel(type: string): string {
  const map: Record<string, string> = {
    endurance: 'Endurance', tempo: 'Tempo', threshold: 'Threshold',
    vo2max: 'VO2max', recovery: 'Recovery', rest: 'Rest',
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
    const isPast = date < today;
    const workout = getWorkoutForDate(dateStr);
    const done = workout ? isRideCompleted(workout.id) : false;
    const type = workout?.type ?? 'rest';
    const zoneC = typeColor(type);
    const isRest = type === 'rest';

    if (locked) {
      return (
        <View key={dateStr} style={[s.dayCard, s.dayCardLocked]}>
          <View style={s.dayCardLeft}>
            <Text style={s.dayName}>{DAY_SHORT[date.getDay()]}</Text>
            <Text style={s.dayDate}>{date.getDate()}</Text>
            <Text style={s.dayMonth}>{MONTH_SHORT[date.getMonth()]}</Text>
          </View>
          <View style={s.lockedRight}>
            <Feather name="lock" size={14} color={c.mutedForeground} />
            <Text style={s.lockedText}>Unlocks Thursday</Text>
          </View>
        </View>
      );
    }

    const cardStyle = [
      s.dayCard,
      isToday && s.dayCardToday,
      done && s.dayCardDone,
      isPast && !done && !isToday && s.dayCardPast,
    ];

    return (
      <TouchableOpacity
        key={dateStr}
        style={cardStyle}
        onPress={() => {
          if (isRest) return;
          if (isToday) {
            router.push('/todays-ride');
          } else {
            router.push(`/workout-details?date=${dateStr}`);
          }
        }}
        activeOpacity={isRest ? 1 : 0.8}
      >
        {/* Left: date column */}
        <View style={[s.dayCardLeft, isToday && s.dayCardLeftToday]}>
          <Text style={[s.dayName, isToday && s.dayNameToday, done && s.dayNameDone]}>
            {DAY_SHORT[date.getDay()]}
          </Text>
          <Text style={[s.dayDate, isToday && s.dayDateToday, done && s.dayDateDone]}>
            {date.getDate()}
          </Text>
          <Text style={[s.dayMonth, isToday && s.dayMonthToday]}>
            {MONTH_SHORT[date.getMonth()]}
          </Text>
        </View>

        {/* Middle: workout info */}
        <View style={s.dayCardMiddle}>
          <View style={[
            s.typeBar,
            { backgroundColor: zoneC + (isRest ? '18' : '30') },
          ]}>
            <Text style={[s.typeBarText, { color: isRest ? c.mutedForeground : zoneC }]}>
              {typeLabel(type)}
            </Text>
          </View>
          {workout && !isRest && (
            <>
              <Text
                style={[s.workoutName, done && s.workoutNameDone]}
                numberOfLines={1}
              >
                {workout.title}
              </Text>
              <View style={s.dayStats}>
                <Text style={[s.dayStat, done && s.dayStatDone, isPast && !done && !isToday && s.dayStatPast]}>
                  {formatDuration(workout.durationMins)}
                </Text>
                <Text style={s.dayStatDot}>·</Text>
                <Text style={[s.dayStat, done && s.dayStatDone, isPast && !done && !isToday && s.dayStatPast]}>
                  {workout.tss} load
                </Text>
              </View>
            </>
          )}
          {isRest && (
            <Text style={s.restLabel}>Recovery</Text>
          )}
        </View>

        {/* Right: status icon */}
        <View style={s.dayCardRight}>
          {done ? (
            <View style={s.doneIconBox}>
              <Feather name="check" size={14} color={c.success} />
            </View>
          ) : isToday && !isRest ? (
            <View style={s.todayIconBox}>
              <Feather name="play" size={13} color={c.primary} />
            </View>
          ) : isRest ? (
            <Feather name="moon" size={16} color={c.mutedForeground} />
          ) : (
            <Feather name="chevron-right" size={18} color={c.mutedForeground} />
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
        <Text style={[s.screenTitle, s.screenTitleAccent]}>Week</Text>
      </View>

      {/* This week */}
      <Text style={s.weekLabel}>THIS WEEK</Text>
      {thisWeekDays.map(d => renderDay(d, false))}

      {/* Next week */}
      <View style={s.weekDivider}>
        <Text style={s.weekLabel}>NEXT WEEK</Text>
        {!nextWeekUnlocked && (
          <Text style={s.lockHint}>Unlocks Thursday</Text>
        )}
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
    screenTitle: {
      fontSize: 28, fontWeight: '700' as const, color: c.foreground,
      fontFamily: 'Inter_700Bold',
    },
    screenTitleAccent: { color: c.primary },

    weekLabel: {
      ...D.sectionLabel,
      color: c.primary,
    },
    weekDivider: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      marginTop: 20, marginBottom: 0,
    },
    lockHint: { fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_400Regular' },

    // ── Day card ──────────────────────────────────────────────────────────
    dayCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      borderRadius: D.radius.lg,
      paddingVertical: 14,
      paddingHorizontal: 16,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: c.border,
    },
    dayCardToday: {
      borderColor: c.primary,
      borderWidth: 1.5,
      backgroundColor: c.primary + '0D',
    },
    dayCardDone: {
      backgroundColor: c.success + '0A',
      borderColor: c.success + '45',
    },
    dayCardPast: { opacity: 0.65 },
    dayCardLocked: { opacity: 0.45 },

    // Left column — date
    dayCardLeft: {
      width: 50,
      marginRight: 14,
      alignItems: 'center',
    },
    dayCardLeftToday: {
      // no extra style needed — colours handled individually
    },
    dayName: {
      fontSize: 11, fontWeight: '700' as const, color: c.mutedForeground,
      fontFamily: 'Inter_700Bold', letterSpacing: 0.6,
    },
    dayNameToday: { color: c.primary },
    dayNameDone:  { color: c.success },
    dayDate: {
      fontSize: 20, fontWeight: '700' as const, color: c.foreground,
      fontFamily: 'Inter_700Bold', marginTop: 1,
    },
    dayDateToday: { color: c.primary },
    dayDateDone:  { color: c.success },
    dayMonth: {
      fontSize: 11, color: c.mutedForeground, fontFamily: 'Inter_500Medium',
      marginTop: 1,
    },
    dayMonthToday: { color: c.primary + 'CC' },

    // Middle column — workout info
    dayCardMiddle: { flex: 1 },
    typeBar: {
      paddingHorizontal: 8, paddingVertical: 4, borderRadius: D.radius.xs,
      alignSelf: 'flex-start', marginBottom: 4,
    },
    typeBarText: {
      fontSize: 11, fontWeight: '700' as const, fontFamily: 'Inter_700Bold', letterSpacing: 0.4,
    },
    workoutName: {
      fontSize: 15, fontWeight: '600' as const, color: c.foreground,
      fontFamily: 'Inter_600SemiBold', marginBottom: 3,
    },
    workoutNameDone: {
      color: c.mutedForeground, textDecorationLine: 'line-through' as const,
    },
    restLabel: {
      fontSize: 13, color: c.mutedForeground, fontFamily: 'Inter_400Regular', marginTop: 2,
    },
    dayStats: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
    },
    dayStat: {
      fontSize: 13, fontWeight: '500' as const, color: c.mutedForeground,
      fontFamily: 'Inter_500Medium',
    },
    dayStatDone: {
      color: c.success, textDecorationLine: 'line-through' as const,
    },
    dayStatPast: { textDecorationLine: 'line-through' as const },
    dayStatDot: { color: c.mutedForeground, fontSize: 12 },

    // Right column — action icon
    dayCardRight: { marginLeft: 10 },
    doneIconBox: {
      width: 28, height: 28, borderRadius: 14,
      backgroundColor: c.success + '22',
      alignItems: 'center', justifyContent: 'center',
    },
    todayIconBox: {
      width: 28, height: 28, borderRadius: 14,
      backgroundColor: c.primary + '22',
      alignItems: 'center', justifyContent: 'center',
    },

    lockedRight: {
      flex: 1, flexDirection: 'row', alignItems: 'center',
      justifyContent: 'flex-end', gap: 6,
    },
    lockedText: { fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_400Regular' },
  });
}
