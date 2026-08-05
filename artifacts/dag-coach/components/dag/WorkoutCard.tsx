/**
 * WorkoutCard — the hero card for today's workout on the Home screen.
 *
 * Rules:
 *   • Always wraps HeroCard — gradient (active) or muted (done/rest).
 *   • Only ONE WorkoutCard per screen (it IS the one HeroCard).
 *   • All text and spacing uses T tokens — no hardcoded values.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { T } from '@/constants/theme';
import { HeroCard } from './HeroCard';
import { typeLabel, formatDuration } from './helpers';
import type { Workout } from '@/context/AppContext';

interface WorkoutCardProps {
  workout:  Workout | null;
  isToday?: boolean;
  isDone?:  boolean;
  onPress?: () => void;
}

export function WorkoutCard({ workout, isDone = false, onPress }: WorkoutCardProps) {
  // Rest or no workout
  if (!workout || workout.type === 'rest') {
    return (
      <HeroCard muted>
        <View style={s.restRow}>
          <Feather name="moon" size={20} color="rgba(255,255,255,0.5)" />
          <Text style={s.restText}>
            {workout?.coachNotes ?? 'Rest day — your body is adapting'}
          </Text>
        </View>
      </HeroCard>
    );
  }

  return (
    <HeroCard onPress={onPress} muted={isDone}>
      {/* Type badge + title row */}
      <View style={s.topRow}>
        <View style={s.topLeft}>
          <View style={s.typeBadge}>
            <Text style={s.typeBadgeText}>{typeLabel(workout.type)}</Text>
          </View>
          <Text style={s.title}>{workout.title}</Text>
        </View>

        <View style={s.chip}>
          {isDone
            ? <Feather name="check" size={14} color={T.colors.white} />
            : <Feather name="play" size={13} color={T.colors.white} />
          }
          <Text style={s.chipText}>{isDone ? 'Done' : 'Ride'}</Text>
        </View>
      </View>

      {/* Stats strip */}
      <View style={s.statsRow}>
        <StatBlock label="Duration" value={formatDuration(workout.durationMins)} />
        <View style={s.statDivider} />
        <StatBlock label="Load"     value={String(workout.tss)} />
        <View style={s.statDivider} />
        <StatBlock label="IF"       value={workout.estimatedIF.toFixed(2)} />
      </View>

      {/* Coach note */}
      <View style={s.note}>
        <Feather name="message-square" size={12} color="rgba(255,255,255,0.65)" />
        <Text style={s.noteText} numberOfLines={2}>{workout.coachNotes}</Text>
      </View>
    </HeroCard>
  );
}

function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.statBlock}>
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  // Top row
  topRow: {
    flexDirection:  'row',
    alignItems:     'flex-start',
    justifyContent: 'space-between',
    marginBottom:   T.space.md,
  },
  topLeft:    { flex: 1, marginRight: T.space.sm },
  typeBadge: {
    backgroundColor:   'rgba(255,255,255,0.22)',
    borderRadius:      T.radius.sm,
    paddingHorizontal: T.space.sm,
    paddingVertical:   T.space.xs,
    alignSelf:         'flex-start',
    marginBottom:      T.space.sm,
  },
  typeBadgeText: {
    fontSize:      11,
    fontWeight:    '600' as const,
    fontFamily:    'Inter_600SemiBold',
    color:         T.colors.white,
    letterSpacing: 0.8,
  },
  title: {
    fontSize:   20,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
    lineHeight: 26,
  },
  chip: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               T.space.xs,
    backgroundColor:   'rgba(255,255,255,0.22)',
    borderRadius:      T.radius.full,
    paddingHorizontal: T.space.md,
    paddingVertical:   T.space.sm - 2,
  },
  chipText: {
    fontSize:   13,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
    color:      T.colors.white,
  },

  // Stats strip
  statsRow: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: 'rgba(255,255,255,0.18)',   // frosted white — light on gradient
    borderRadius:    T.radius.md,
    padding:         T.space.md,
    marginBottom:    T.space.md,
  },
  statBlock:   { flex: 1, alignItems: 'center' },
  statValue: {
    fontSize:   18,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  statLabel: {
    fontSize:      10,
    fontFamily:    'Inter_600SemiBold',
    fontWeight:    '600' as const,
    color:         'rgba(255,255,255,0.65)',
    marginTop:     2,
    letterSpacing: 0.4,
  },
  statDivider: {
    width:           1,
    height:          28,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },

  // Coach note
  note: {
    flexDirection: 'row',
    alignItems:    'flex-start',
    gap:           T.space.sm,
  },
  noteText: {
    flex:       1,
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.75)',
    lineHeight: 18,
  },

  // Rest
  restRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           T.space.md,
  },
  restText: {
    flex:       1,
    fontSize:   14,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.7)',
    lineHeight: 20,
  },
});
