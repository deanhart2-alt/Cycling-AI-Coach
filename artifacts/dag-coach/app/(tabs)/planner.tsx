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

    if (locked) {
      return (
        <View key={dateStr} style={[s.dayCard, s.dayCardLocked]}>
          <View style={s.dayCardLeft}>
            <Text style={s.dayName}>{DAY_SHORT[date.getDay()]}</Text>
            <Text style={s.dayDate}>{date.getDate()} {MONTH_SHORT[date.getMonth()]}</Text>
          </View>
          <View style={s.lockedRight}>
            <Feather name="lock" size={14} color={c.mutedForeground} />
            <Text style={s.lockedText}>Unlocks Thursday</Text>
          </View>
        </View>
      );
    }

    return (
      <TouchableOpacity
        key={dateStr}
        style={[s.dayCard, isToday && s.dayCardToday, done && s.dayCardDone]}
        onPress={() => {
          if (type === 'rest') return;
          if (isToday) {
            router.push('/todays-ride');
          } else {
            router.push(`/workout-details?date=${dateStr}`);
          }
        }}
        activeOpacity={type === 'rest' ? 1 : 0.8}
      >
        <View style={s.dayCardLeft}>
          <Text style={[s.dayName, isToday && s.dayNameToday]}>{DAY_SHORT[date.getDay()]}</Text>
          <Text style={[s.dayDate, isToday && s.dayDateToday]}>{date.getDate()} {MONTH_SHORT[date.getMonth()]}</Text>
          {isToday && <View style={s.todayDot} />}
        </View>

        <View style={s.dayCardMiddle}>
          <View style={[s.typeBar, { backgroundColor: zoneC + '22' }]}>
            <Text style={[s.typeBarText, { color: zoneC }]}>{typeLabel(type)}</Text>
          </View>
          {workout && workout.type !== 'rest' && (
            <View style={s.dayStats}>
              <Text style={[s.dayStat, done && s.dayStatDone, isPast && !done && s.dayStatPast]}>
                {formatDuration(workout.durationMins)}
              </Text>
              <Text style={s.dayStatDot}>·</Text>
              <Text style={[s.dayStat, done && s.dayStatDone, isPast && !done && s.dayStatPast]}>
                {workout.tss} load
              </Text>
            </View>
          )}
        </View>

        <View style={s.dayCardRight}>
          {done ? (
            <Feather name="check-circle" size={20} color={c.success} />
          ) : type !== 'rest' ? (
            <Feather name="chevron-right" size={18} color={c.mutedForeground} />
          ) : (
            <Feather name="moon" size={16} color={c.mutedForeground} />
          )}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Text style={s.screenTitle}>Your Week</Text>

      <Text style={s.weekLabel}>THIS WEEK</Text>
      {thisWeekDays.map(d => renderDay(d, false))}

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
    screenTitle: {
      fontSize: 26, fontWeight: '700' as const, color: c.foreground,
      fontFamily: 'Inter_700Bold', marginBottom: 28,
    },
    weekLabel: {
      ...D.sectionLabel,
      color: c.mutedForeground,
    },
    weekDivider: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      marginTop: 16, marginBottom: 0,
    },
    lockHint: { fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_400Regular' },
    dayCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      borderRadius: D.radius.lg,
      padding: 16,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: c.border,
    },
    dayCardToday: { borderColor: c.primary },
    // Done: intentional treatment — keep text muted/struck-through, but no blanket opacity
    dayCardDone: { backgroundColor: c.card },
    dayCardLocked: { opacity: 0.5 },
    dayCardLeft: { width: 52, marginRight: 14 },
    dayName: { fontSize: 11, fontWeight: '600' as const, color: c.mutedForeground, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.5 },
    dayNameToday: { color: c.primary },
    dayDate: { fontSize: 15, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold', marginTop: 2 },
    dayDateToday: { color: c.primary },
    todayDot: {
      width: 6, height: 6, borderRadius: 3, backgroundColor: c.primary, marginTop: 4,
    },
    dayCardMiddle: { flex: 1 },
    typeBar: {
      paddingHorizontal: 8, paddingVertical: 4, borderRadius: D.radius.xs, alignSelf: 'flex-start',
    },
    typeBarText: { fontSize: 11, fontWeight: '600' as const, fontFamily: 'Inter_600SemiBold' },
    dayStats: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 },
    dayStat: { fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_400Regular' },
    dayStatDone: { color: c.success, textDecorationLine: 'line-through' as const, opacity: 0.7 },
    dayStatPast: { textDecorationLine: 'line-through' as const },
    dayStatDot: { color: c.mutedForeground, fontSize: 12 },
    dayCardRight: { marginLeft: 10 },
    lockedRight: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
    lockedText: { fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_400Regular' },
  });
}
