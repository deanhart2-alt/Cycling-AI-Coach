/**
 * Planner screen — approved design (August 2026) extended with v1.0 Monthly Training Calendar.
 *
 * Week view (preserved verbatim):
 *   Normal day cards  →  pure black (#000000) + 2px white border + white text
 *   TODAY card        →  full DAG gradient (pink → orange → yellow)
 *
 * Month view (new):
 *   - Navigate backwards/forwards through months & years + Today button
 *   - Colour-coded completed (orange), planned (white), missed (pink), rest (dim)
 *   - Tap any date to view workouts + multiple rides, reschedule future workouts,
 *     or log historical/additional rides
 *   - Weekly and monthly deduplicated training summaries
 */
import React, { useMemo, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import {
  useFonts,
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
} from '@expo-google-fonts/inter';

import { useApp } from '@/context/AppContext';
import type { Workout, CompletedRide } from '@/context/AppContext';
import { T } from '@/constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { SectionHeader, typeLabel, formatDuration } from '@/components/dag';
import {
  buildMonthGrid,
  classifyDayStatus,
  computePeriodSummary,
  getMonthBoundsIso,
  getWeekBoundsIso,
  addDaysIso,
  parseIsoDate,
  type DayStatus,
} from '@/utils/trainingCalendar';
import { FEELING_LABELS, type StructuredFeeling } from '@/utils/feedbackInterpreter';

// ── Constants ─────────────────────────────────────────────────────────────────

const DAY_NAMES   = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MON_HEADERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MONTH_ABBR  = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTH_FULL  = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

const STATUS_COLOR: Record<DayStatus, string> = {
  completed: '#FF7A00',                   // DAG orange
  planned:   '#FFFFFF',                   // crisp white
  missed:    '#FF007A',                   // DAG pink
  rest:      'rgba(255,255,255,0.22)',    // muted rest
};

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

// ── Week view sub-components (preserved approved styling) ─────────────────────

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

function VertDivider({ onGradient = false }: { onGradient?: boolean }) {
  return (
    <View style={[
      s.vertDivider,
      { backgroundColor: onGradient ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.18)' },
    ]} />
  );
}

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
      <View style={s.typeRow}>
        <View style={s.typeDot} />
        <Text style={s.typeLabelText}>
          {typeLabel(workout?.type ?? 'rest')}
        </Text>
      </View>

      <Text style={s.workoutTitle}>
        {isRest ? 'Rest Day' : workout!.title}
      </Text>

      <Text style={[s.metaText, { color: `rgba(255,255,255,${metaOpacity})` }]}>
        {isRest
          ? 'Recovery'
          : `${formatDuration(workout!.durationMins)} · TSS ${workout!.tss}`
        }
      </Text>
    </View>
  );
}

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

  const rightIcon = (() => {
    if (locked)     return <Feather name="lock"          size={14} color="rgba(255,255,255,0.40)" />;
    if (day.isDone) return <Feather name="check-circle"  size={16} color={T.colors.white} />;
    if (isRest)     return <Feather name="moon"          size={14} color={T.colors.white} />;
    return           <Feather name="chevron-right"       size={16} color="rgba(255,255,255,0.55)" />;
  })();

  if (day.isToday) {
    const gradientContent = (
      <>
        <View style={s.todayBadgeRow}>
          <View style={s.todayBadge}>
            <Text style={s.todayBadgeText}>TODAY</Text>
          </View>
        </View>
        <View style={s.cardRow}>
          <DateColumn date={day.date} onGradient />
          <VertDivider onGradient />
          <WorkoutContent workout={workout} metaOpacity={0.82} />
          <View style={s.rightSlot}>{rightIcon}</View>
        </View>
      </>
    );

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

// ── Compact summary bar component ─────────────────────────────────────────────

function SummaryCard({
  label,
  rides,
  durationMins,
  distanceKm,
  tss,
}: {
  label: string;
  rides: number;
  durationMins: number;
  distanceKm: number;
  tss: number;
}) {
  return (
    <View style={s.summaryCard}>
      <Text style={s.summaryTitle}>{label}</Text>
      <View style={s.summaryRow}>
        <View style={s.summaryStat}>
          <Text style={s.summaryValue}>{rides}</Text>
          <Text style={s.summaryLabel}>RIDES</Text>
        </View>
        <View style={s.summaryStat}>
          <Text style={s.summaryValue}>{formatDuration(durationMins)}</Text>
          <Text style={s.summaryLabel}>TIME</Text>
        </View>
        <View style={s.summaryStat}>
          <Text style={s.summaryValue}>{distanceKm > 0 ? `${distanceKm} km` : '—'}</Text>
          <Text style={s.summaryLabel}>DIST</Text>
        </View>
        <View style={s.summaryStat}>
          <Text style={s.summaryValue}>{tss}</Text>
          <Text style={s.summaryLabel}>TSS</Text>
        </View>
      </View>
    </View>
  );
}

// ── Logged ride item card ─────────────────────────────────────────────────────

function LoggedRideCard({ ride }: { ride: CompletedRide }) {
  const feelingText =
    ride.structuredFeeling && FEELING_LABELS[ride.structuredFeeling as StructuredFeeling]
      ? FEELING_LABELS[ride.structuredFeeling as StructuredFeeling]
      : ride.feeling;

  const metrics: string[] = [];
  if (ride.durationMins) metrics.push(formatDuration(ride.durationMins));
  if (ride.distanceKm) metrics.push(`${ride.distanceKm} km`);
  if (ride.avgPowerWatts) metrics.push(`${ride.avgPowerWatts} W`);
  if (ride.avgHeartRate) metrics.push(`${ride.avgHeartRate} bpm`);
  if (ride.tss) metrics.push(`TSS ${ride.tss}`);

  return (
    <View style={s.rideItemCard}>
      <View style={s.rideItemTop}>
        <View style={s.rideItemBadgeRow}>
          <Feather name="check-circle" size={14} color="#FF7A00" />
          <Text style={s.rideItemTitle}>{ride.title || 'Completed Ride'}</Text>
        </View>
        {ride.rpe !== undefined && (
          <View style={s.rpePill}>
            <Text style={s.rpePillText}>RPE {ride.rpe}/10</Text>
          </View>
        )}
      </View>

      {metrics.length > 0 && (
        <Text style={s.rideMetricsLine}>{metrics.join(' · ')}</Text>
      )}

      {!!feelingText && (
        <Text style={s.rideFeelingLine}>Feeling: {feelingText}</Text>
      )}

      {!!ride.notes && (
        <Text style={s.rideNotesLine}>{ride.notes}</Text>
      )}
    </View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function PlannerScreen() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
  });

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    workouts,
    completedRides,
    getWorkoutForDate,
    getRidesForDate,
    isRideCompleted,
    rescheduleWorkout,
    isLoading,
  } = useApp();

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  const [viewMode, setViewMode]         = useState<'week' | 'month'>('week');
  const [calYear, setCalYear]           = useState(today.getFullYear());
  const [calMonth, setCalMonth]         = useState(today.getMonth()); // 0-indexed
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);

  // ── Week view data (preserved) ──────────────────────────────────────────
  const weeks = useMemo<WeekData[]>(() => {
    const now = new Date();
    const dow = now.getDay();
    const thisMonday = new Date(now);
    thisMonday.setDate(now.getDate() + (dow === 0 ? -6 : 1 - dow));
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
  }, [workouts, completedRides, todayStr]);

  // ── Month calendar grid & summaries ─────────────────────────────────────
  const monthCells = useMemo(
    () => buildMonthGrid(calYear, calMonth, todayStr),
    [calYear, calMonth, todayStr],
  );

  const monthSummary = useMemo(() => {
    const { startDate, endDate } = getMonthBoundsIso(calYear, calMonth);
    return computePeriodSummary({ startDate, endDate, workouts, completedRides, todayStr });
  }, [calYear, calMonth, workouts, completedRides, todayStr]);

  const selectedWeekSummary = useMemo(() => {
    const { startDate, endDate } = getWeekBoundsIso(selectedDate);
    return computePeriodSummary({ startDate, endDate, workouts, completedRides, todayStr });
  }, [selectedDate, workouts, completedRides, todayStr]);

  const selectedWorkout = getWorkoutForDate(selectedDate) ?? null;
  const selectedRides   = getRidesForDate(selectedDate);
  const selectedWorkoutDone = selectedWorkout ? isRideCompleted(selectedWorkout.id) : false;
  const canRescheduleSelected =
    selectedWorkout !== null &&
    selectedWorkout.type !== 'rest' &&
    selectedDate >= todayStr &&
    !selectedWorkoutDone;

  // Reschedule candidate dates: next 7 days from today (excluding selectedDate)
  const rescheduleTargets = useMemo(() => {
    const opts: { dateStr: string; label: string }[] = [];
    for (let offset = 0; offset <= 10 && opts.length < 7; offset++) {
      const candidate = addDaysIso(todayStr, offset);
      if (candidate === selectedDate) continue;
      const d = parseIsoDate(candidate);
      opts.push({
        dateStr: candidate,
        label: `${DAY_NAMES[d.getDay()]} ${d.getDate()} ${MONTH_ABBR[d.getMonth()]}`,
      });
    }
    return opts;
  }, [todayStr, selectedDate]);

  function stepMonth(delta: number) {
    const next = new Date(calYear, calMonth + delta, 1);
    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
    setRescheduleOpen(false);
  }

  function stepYear(delta: number) {
    setCalYear(y => y + delta);
    setRescheduleOpen(false);
  }

  function jumpToToday() {
    const now = new Date();
    setCalYear(now.getFullYear());
    setCalMonth(now.getMonth());
    setSelectedDate(todayStr);
    setRescheduleOpen(false);
  }

  async function handleRescheduleTo(targetDate: string) {
    const res = await rescheduleWorkout(selectedDate, targetDate);
    if (!res.ok) {
      Alert.alert('Cannot reschedule', res.error ?? 'Please choose another date.');
      return;
    }
    setRescheduleOpen(false);
    setSelectedDate(targetDate);
  }

  if (!fontsLoaded || isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: T.colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={T.colors.orange} />
      </View>
    );
  }

  const selectedDateObj = parseIsoDate(selectedDate);
  const selectedDateLabel = `${DAY_NAMES[selectedDateObj.getDay()]} ${selectedDateObj.getDate()} ${MONTH_ABBR[selectedDateObj.getMonth()]} ${selectedDateObj.getFullYear()}`;

  return (
    <ScrollView
      style={[s.root, { backgroundColor: T.colors.background }]}
      contentContainerStyle={[
        s.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 96 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Header row + Log Ride quick action ──────────────────────────── */}
      <View style={s.topHeaderRow}>
        <Text style={s.screenTitle}>
          {viewMode === 'week' ? 'Training Week' : 'Training Calendar'}
        </Text>
        <TouchableOpacity
          style={s.logRideBtn}
          onPress={() =>
            router.push({
              pathname: '/complete-ride',
              params: { date: viewMode === 'month' ? selectedDate : todayStr, mode: 'manual' },
            })
          }
          activeOpacity={0.85}
        >
          <Feather name="plus" size={14} color="#FFFFFF" />
          <Text style={s.logRideBtnText}>Log Ride</Text>
        </TouchableOpacity>
      </View>

      {/* ── Week | Month segmented toggle ───────────────────────────────── */}
      <View style={s.segmentWrap}>
        <TouchableOpacity
          style={[s.segmentBtn, viewMode === 'week' && s.segmentBtnActive]}
          onPress={() => setViewMode('week')}
          activeOpacity={0.8}
        >
          <Text style={[s.segmentText, viewMode === 'week' && s.segmentTextActive]}>Week</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.segmentBtn, viewMode === 'month' && s.segmentBtnActive]}
          onPress={() => setViewMode('month')}
          activeOpacity={0.8}
        >
          <Text style={[s.segmentText, viewMode === 'month' && s.segmentTextActive]}>Month</Text>
        </TouchableOpacity>
      </View>

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* WEEK VIEW (preserved approved design)                             */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {viewMode === 'week' && (
        <>
          {weeks.map(week => (
            <View key={week.label} style={s.weekBlock}>
              <SectionHeader label={week.label} style={s.weekLabel} />

              {week.days.map(day => (
                <DayCard
                  key={day.dateStr}
                  day={day}
                  locked={week.locked}
                  onPress={
                    day.isToday
                      ? () => router.push('/todays-ride')
                      : day.workout && day.workout.type !== 'rest'
                        ? () => router.push({ pathname: '/workout-details', params: { date: day.dateStr } })
                        : undefined
                  }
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
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════ */}
      {/* MONTH VIEW (v1.0 full training calendar & history)                */}
      {/* ══════════════════════════════════════════════════════════════════ */}
      {viewMode === 'month' && (
        <>
          {/* Month / Year navigation bar + Today button */}
          <View style={s.calNavBar}>
            <View style={s.calNavControls}>
              <TouchableOpacity style={s.navIconBtn} onPress={() => stepYear(-1)} activeOpacity={0.7}>
                <Feather name="chevrons-left" size={16} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity style={s.navIconBtn} onPress={() => stepMonth(-1)} activeOpacity={0.7}>
                <Feather name="chevron-left" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <Text style={s.calMonthLabel}>
              {MONTH_FULL[calMonth]} {calYear}
            </Text>

            <View style={s.calNavControls}>
              <TouchableOpacity style={s.navIconBtn} onPress={() => stepMonth(1)} activeOpacity={0.7}>
                <Feather name="chevron-right" size={18} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity style={s.navIconBtn} onPress={() => stepYear(1)} activeOpacity={0.7}>
                <Feather name="chevrons-right" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={s.calSubBar}>
            {/* Colour-coded legend */}
            <View style={s.legendRow}>
              <View style={s.legendItem}>
                <View style={[s.legendDot, { backgroundColor: STATUS_COLOR.completed }]} />
                <Text style={s.legendText}>Done</Text>
              </View>
              <View style={s.legendItem}>
                <View style={[s.legendDot, { backgroundColor: STATUS_COLOR.planned }]} />
                <Text style={s.legendText}>Planned</Text>
              </View>
              <View style={s.legendItem}>
                <View style={[s.legendDot, { backgroundColor: STATUS_COLOR.missed }]} />
                <Text style={s.legendText}>Missed</Text>
              </View>
              <View style={s.legendItem}>
                <View style={[s.legendDot, { backgroundColor: STATUS_COLOR.rest }]} />
                <Text style={s.legendText}>Rest</Text>
              </View>
            </View>

            <TouchableOpacity style={s.todayJumpBtn} onPress={jumpToToday} activeOpacity={0.8}>
              <Text style={s.todayJumpText}>Today</Text>
            </TouchableOpacity>
          </View>

          {/* Monthly calendar grid */}
          <View style={s.calCard}>
            <View style={s.calHeaderRow}>
              {MON_HEADERS.map((h, i) => (
                <Text key={i} style={s.calHeaderCell}>{h}</Text>
              ))}
            </View>

            <View style={s.calGrid}>
              {monthCells.map(cell => {
                const w = getWorkoutForDate(cell.dateStr) ?? null;
                const rides = getRidesForDate(cell.dateStr);
                const status = classifyDayStatus({
                  dateStr: cell.dateStr,
                  todayStr,
                  workout: w,
                  rides,
                });
                const isSelected = cell.dateStr === selectedDate;
                return (
                  <TouchableOpacity
                    key={cell.dateStr}
                    style={[
                      s.calCell,
                      cell.isToday && s.calCellToday,
                      isSelected && s.calCellSelected,
                    ]}
                    onPress={() => {
                      setSelectedDate(cell.dateStr);
                      setRescheduleOpen(false);
                    }}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        s.calCellNum,
                        !cell.inCurrentMonth && s.calCellDim,
                        isSelected && s.calCellNumSelected,
                      ]}
                    >
                      {cell.dayNum}
                    </Text>
                    <View style={s.calDotRow}>
                      <View
                        style={[
                          s.calStatusDot,
                          { backgroundColor: STATUS_COLOR[status] },
                          !cell.inCurrentMonth && { opacity: 0.35 },
                        ]}
                      />
                      {rides.length > 1 && (
                        <Text style={s.multiRideBadge}>×{rides.length}</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Selected Date Detail Panel */}
          <View style={s.detailPanel}>
            <View style={s.detailHeaderRow}>
              <Text style={s.detailDateTitle}>{selectedDateLabel}</Text>
              <TouchableOpacity
                style={s.logDateBtn}
                onPress={() =>
                  router.push({
                    pathname: '/complete-ride',
                    params: { date: selectedDate, mode: 'manual' },
                  })
                }
                activeOpacity={0.8}
              >
                <Feather name="plus" size={12} color="#FF7A00" />
                <Text style={s.logDateBtnText}>Log Ride</Text>
              </TouchableOpacity>
            </View>

            {/* Planned workout for selected date */}
            {selectedWorkout && selectedWorkout.type !== 'rest' ? (
              <View style={s.plannedBox}>
                <View style={s.plannedTopRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.plannedType}>
                      PLANNED · {typeLabel(selectedWorkout.type)}
                    </Text>
                    <Text style={s.plannedTitle}>{selectedWorkout.title}</Text>
                    <Text style={s.plannedMeta}>
                      {formatDuration(selectedWorkout.durationMins)} · TSS {selectedWorkout.tss}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={s.viewWorkoutBtn}
                    onPress={() =>
                      selectedDate === todayStr
                        ? router.push('/todays-ride')
                        : router.push({ pathname: '/workout-details', params: { date: selectedDate } })
                    }
                    activeOpacity={0.8}
                  >
                    <Text style={s.viewWorkoutBtnText}>View</Text>
                  </TouchableOpacity>
                </View>

                {canRescheduleSelected && (
                  <>
                    <TouchableOpacity
                      style={s.rescheduleToggle}
                      onPress={() => setRescheduleOpen(o => !o)}
                      activeOpacity={0.8}
                    >
                      <Feather name="calendar" size={13} color="#FF7A00" />
                      <Text style={s.rescheduleToggleText}>
                        {rescheduleOpen ? 'Cancel reschedule' : 'Reschedule workout'}
                      </Text>
                    </TouchableOpacity>

                    {rescheduleOpen && (
                      <View style={s.rescheduleChips}>
                        {rescheduleTargets.map(opt => (
                          <TouchableOpacity
                            key={opt.dateStr}
                            style={s.rescheduleChip}
                            onPress={() => handleRescheduleTo(opt.dateStr)}
                            activeOpacity={0.8}
                          >
                            <Text style={s.rescheduleChipText}>{opt.label}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </>
                )}
              </View>
            ) : (
              <Text style={s.restNote}>
                {selectedRides.length > 0 ? 'No planned workout — rides logged below.' : 'Rest day — no workout scheduled.'}
              </Text>
            )}

            {/* Logged rides for selected date (supports multiple rides per day) */}
            {selectedRides.length > 0 && (
              <View style={s.ridesSection}>
                <Text style={s.ridesSectionLabel}>
                  LOGGED RIDES ({selectedRides.length})
                </Text>
                {selectedRides.map((r, idx) => (
                  <LoggedRideCard key={r.id ?? `${r.workoutId}-${idx}`} ride={r} />
                ))}
              </View>
            )}
          </View>

          {/* Weekly & Monthly Training Summaries */}
          <SummaryCard
            label={`MONTH SUMMARY · ${MONTH_FULL[calMonth].toUpperCase()} ${calYear}`}
            rides={monthSummary.completedCount}
            durationMins={monthSummary.totalDurationMins}
            distanceKm={monthSummary.totalDistanceKm}
            tss={monthSummary.totalTss}
          />
          <SummaryCard
            label={`WEEK SUMMARY · ${selectedWeekSummary.startDate} TO ${selectedWeekSummary.endDate}`}
            rides={selectedWeekSummary.completedCount}
            durationMins={selectedWeekSummary.totalDurationMins}
            distanceKm={selectedWeekSummary.totalDistanceKm}
            tss={selectedWeekSummary.totalTss}
          />
        </>
      )}
    </ScrollView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root:    { flex: 1 },
  content: { paddingHorizontal: T.space.md },

  topHeaderRow: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginBottom:   T.space.md,
  },
  screenTitle: {
    ...T.type.hero,
  },
  logRideBtn: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               6,
    backgroundColor:   '#FF7A00',
    paddingHorizontal: 12,
    paddingVertical:   8,
    borderRadius:      T.radius.full,
  },
  logRideBtnText: {
    fontSize:   12,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
    color:      '#FFFFFF',
  },

  // Week | Month segmented control
  segmentWrap: {
    flexDirection:   'row',
    backgroundColor: '#111111',
    borderRadius:    T.radius.md,
    padding:         4,
    marginBottom:    T.space.lg,
    borderWidth:     1,
    borderColor:     'rgba(255,255,255,0.08)',
  },
  segmentBtn: {
    flex:            1,
    paddingVertical: 9,
    alignItems:      'center',
    borderRadius:    10,
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  segmentText: {
    fontSize:   13,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
    color:      'rgba(255,255,255,0.60)',
  },
  segmentTextActive: {
    color: '#000000',
  },

  // ── Week view styles (preserved approved design) ──────────────────────────
  weekBlock: { marginBottom: T.space.xl },
  weekLabel: { marginBottom: T.space.sm },

  cardRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           T.space.md,
  },
  cardWrapper: {
    marginBottom: T.space.sm,
  },
  dayCard: {
    backgroundColor:   '#000000',
    borderRadius:      T.radius.lg,
    borderWidth:       2,
    borderColor:       '#FFFFFF',
    paddingHorizontal: T.space.md,
    paddingVertical:   T.space.md,
  },
  dayCardLocked: {
    opacity: 0.50,
  },

  dateCol: {
    width:      44,
    alignItems: 'center',
  },
  dayName: {
    fontSize:      10,
    fontFamily:    'Inter_600SemiBold',
    fontWeight:    '600' as const,
    letterSpacing: 0.6,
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
  },
  vertDivider: {
    width:     1,
    alignSelf: 'stretch',
  },
  workoutContent: {
    flex: 1,
  },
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
    backgroundColor: '#FFFFFF',
  },
  typeLabelText: {
    fontSize:      10,
    fontFamily:    'Inter_600SemiBold',
    fontWeight:    '600' as const,
    letterSpacing: 1.0,
    color:         '#FFFFFF',
  },
  workoutTitle: {
    fontSize:     17,
    fontFamily:   'Inter_700Bold',
    fontWeight:   '700' as const,
    color:        '#FFFFFF',
    marginBottom: 2,
  },
  metaText: {
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    fontWeight: '400' as const,
  },
  rightSlot: {
    width:      24,
    alignItems: 'center',
  },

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
    backgroundColor:   '#FFFFFF',
    borderRadius:      T.radius.full,
    paddingHorizontal: 10,
    paddingVertical:   4,
  },
  todayBadgeText: {
    fontSize:      11,
    fontFamily:    'Inter_700Bold',
    fontWeight:    '700' as const,
    letterSpacing: 0.5,
    color:         '#111111',
  },

  // ── Month calendar styles ─────────────────────────────────────────────────
  calNavBar: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginBottom:   10,
  },
  calNavControls: {
    flexDirection: 'row',
    gap:           6,
  },
  navIconBtn: {
    width:           34,
    height:          34,
    borderRadius:    10,
    backgroundColor: '#111111',
    alignItems:      'center',
    justifyContent:  'center',
    borderWidth:     1,
    borderColor:     'rgba(255,255,255,0.10)',
  },
  calMonthLabel: {
    fontSize:   16,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700' as const,
    color:      '#FFFFFF',
  },
  calSubBar: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginBottom:   12,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           4,
  },
  legendDot: {
    width:        7,
    height:       7,
    borderRadius: 4,
  },
  legendText: {
    fontSize:   11,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.60)',
  },
  todayJumpBtn: {
    paddingHorizontal: 12,
    paddingVertical:   5,
    borderRadius:      T.radius.full,
    backgroundColor:   '#181818',
    borderWidth:       1,
    borderColor:       '#FF7A00',
  },
  todayJumpText: {
    fontSize:   11,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
    color:      '#FF7A00',
  },

  calCard: {
    backgroundColor: '#111111',
    borderRadius:    T.radius.lg,
    padding:         12,
    marginBottom:    T.space.md,
    borderWidth:     1,
    borderColor:     'rgba(255,255,255,0.08)',
  },
  calHeaderRow: {
    flexDirection: 'row',
    marginBottom:  8,
  },
  calHeaderCell: {
    width:      '14.285%',
    textAlign:  'center',
    fontSize:   11,
    fontFamily: 'Inter_600SemiBold',
    color:      'rgba(255,255,255,0.45)',
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap:      'wrap',
  },
  calCell: {
    width:          '14.285%',
    aspectRatio:    1,
    alignItems:     'center',
    justifyContent: 'center',
    borderRadius:   10,
    gap:            3,
  },
  calCellToday: {
    borderWidth: 1,
    borderColor: '#FF007A',
  },
  calCellSelected: {
    backgroundColor: 'rgba(255,122,0,0.22)',
    borderWidth:     1,
    borderColor:     '#FF7A00',
  },
  calCellNum: {
    fontSize:   13,
    fontFamily: 'Inter_600SemiBold',
    color:      '#FFFFFF',
  },
  calCellDim: {
    color: 'rgba(255,255,255,0.25)',
  },
  calCellNumSelected: {
    color: '#FFFFFF',
  },
  calDotRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           2,
  },
  calStatusDot: {
    width:        6,
    height:       6,
    borderRadius: 3,
  },
  multiRideBadge: {
    fontSize:   9,
    fontFamily: 'Inter_700Bold',
    color:      '#FFD400',
  },

  // ── Selected date detail panel ────────────────────────────────────────────
  detailPanel: {
    backgroundColor: '#111111',
    borderRadius:    T.radius.lg,
    padding:         16,
    marginBottom:    T.space.md,
    borderWidth:     1,
    borderColor:     'rgba(255,255,255,0.10)',
    gap:             12,
  },
  detailHeaderRow: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
  },
  detailDateTitle: {
    fontSize:   15,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700' as const,
    color:      '#FFFFFF',
  },
  logDateBtn: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    paddingHorizontal: 10,
    paddingVertical:   6,
    borderRadius:      8,
    backgroundColor:   '#1B1B1B',
    borderWidth:       1,
    borderColor:       'rgba(255,122,0,0.40)',
  },
  logDateBtnText: {
    fontSize:   12,
    fontFamily: 'Inter_600SemiBold',
    color:      '#FF7A00',
  },
  plannedBox: {
    backgroundColor: '#0A0A0A',
    borderRadius:    14,
    padding:         12,
    borderWidth:     1,
    borderColor:     'rgba(255,255,255,0.14)',
    gap:             10,
  },
  plannedTopRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           10,
  },
  plannedType: {
    fontSize:      10,
    fontFamily:    'Inter_700Bold',
    letterSpacing: 0.8,
    color:         '#FF7A00',
    marginBottom:  2,
  },
  plannedTitle: {
    fontSize:   15,
    fontFamily: 'Inter_600SemiBold',
    color:      '#FFFFFF',
  },
  plannedMeta: {
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.55)',
    marginTop:  2,
  },
  viewWorkoutBtn: {
    paddingHorizontal: 12,
    paddingVertical:   7,
    borderRadius:      8,
    backgroundColor:   '#1D1D1D',
  },
  viewWorkoutBtnText: {
    fontSize:   12,
    fontFamily: 'Inter_600SemiBold',
    color:      '#FFFFFF',
  },
  rescheduleToggle: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           6,
    paddingTop:    8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.10)',
  },
  rescheduleToggleText: {
    fontSize:   12,
    fontFamily: 'Inter_600SemiBold',
    color:      '#FF7A00',
  },
  rescheduleChips: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           6,
  },
  rescheduleChip: {
    paddingHorizontal: 10,
    paddingVertical:   6,
    borderRadius:      8,
    backgroundColor:   '#1C1C1C',
    borderWidth:       1,
    borderColor:       'rgba(255,255,255,0.14)',
  },
  rescheduleChipText: {
    fontSize:   11,
    fontFamily: 'Inter_500Medium',
    color:      '#FFFFFF',
  },
  restNote: {
    fontSize:   13,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.55)',
  },

  // Logged rides list
  ridesSection: {
    gap: 8,
  },
  ridesSectionLabel: {
    fontSize:      10,
    fontFamily:    'Inter_700Bold',
    letterSpacing: 0.8,
    color:         'rgba(255,255,255,0.50)',
  },
  rideItemCard: {
    backgroundColor: '#0A0A0A',
    borderRadius:    12,
    padding:         12,
    borderWidth:     1,
    borderColor:     'rgba(255,122,0,0.28)',
    gap:             4,
  },
  rideItemTop: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    gap:            8,
  },
  rideItemBadgeRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           6,
    flex:          1,
  },
  rideItemTitle: {
    fontSize:   14,
    fontFamily: 'Inter_600SemiBold',
    color:      '#FFFFFF',
  },
  rpePill: {
    paddingHorizontal: 8,
    paddingVertical:   3,
    borderRadius:      T.radius.full,
    backgroundColor:   'rgba(255,122,0,0.18)',
  },
  rpePillText: {
    fontSize:   10,
    fontFamily: 'Inter_700Bold',
    color:      '#FF7A00',
  },
  rideMetricsLine: {
    fontSize:   12,
    fontFamily: 'Inter_500Medium',
    color:      'rgba(255,255,255,0.82)',
  },
  rideFeelingLine: {
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.60)',
  },
  rideNotesLine: {
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.48)',
    fontStyle:  'italic',
  },

  // Summaries
  summaryCard: {
    backgroundColor: '#111111',
    borderRadius:    T.radius.lg,
    padding:         14,
    marginBottom:    T.space.sm,
    borderWidth:     1,
    borderColor:     'rgba(255,255,255,0.08)',
    gap:             10,
  },
  summaryTitle: {
    fontSize:      10,
    fontFamily:    'Inter_700Bold',
    letterSpacing: 0.8,
    color:         'rgba(255,255,255,0.50)',
  },
  summaryRow: {
    flexDirection:  'row',
    justifyContent: 'space-between',
  },
  summaryStat: {
    alignItems: 'center',
    flex:       1,
  },
  summaryValue: {
    fontSize:   16,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700' as const,
    color:      '#FFFFFF',
  },
  summaryLabel: {
    fontSize:      10,
    fontFamily:    'Inter_500Medium',
    color:         'rgba(255,255,255,0.45)',
    marginTop:     2,
    letterSpacing: 0.6,
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
    gap:        T.space.sm,
  },
  emptyTitle: { ...T.type.heading, marginTop: T.space.sm },
  emptySub:   { ...T.type.caption, textAlign: 'center', maxWidth: 260 },
});
