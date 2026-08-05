/**
 * WorkoutCard — the hero card for today's workout on the Home screen.
 *
 * Rules:
 *   • Always wraps a HeroCard (gradient for active, muted for done/rest).
 *   • Only ONE WorkoutCard per screen (it IS the one HeroCard).
 *   • Uses typeLabel and formatDuration from helpers — no hardcoded strings.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { T } from '@/constants/theme';
import { HeroCard } from './HeroCard';
import { typeLabel, formatDuration } from './helpers';
import type { Workout } from '@/context/AppContext';

interface WorkoutCardProps {
  workout:   Workout | null;
  isToday?:  boolean;
  isDone?:   boolean;
  onPress?:  () => void;
}

export function WorkoutCard({ workout, isDone = false, onPress }: WorkoutCardProps) {
  // Rest or no workout
  if (!workout || workout.type === 'rest') {
    return (
      <HeroCard muted>
        <View style={s.restRow}>
          <Feather name="moon" size={20} color="rgba(255,255,255,0.55)" />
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

        {isDone ? (
          <View style={s.chip}>
            <Feather name="check" size={14} color={T.colors.white} />
            <Text style={s.chipText}>Done</Text>
          </View>
        ) : (
          <View style={s.chip}>
            <Feather name="play" size={13} color={T.colors.white} />
            <Text style={s.chipText}>Ride</Text>
          </View>
        )}
      </View>

      {/* Stats strip */}
      <View style={s.statsRow}>
        <StatBlock label="Duration" value={formatDuration(workout.durationMins)} />
        <View style={s.statDivider} />
        <StatBlock label="Load" value={String(workout.tss)} />
        <View style={s.statDivider} />
        <StatBlock label="IF" value={workout.estimatedIF.toFixed(2)} />
      </View>

      {/* Coach note */}
      <View style={s.note}>
        <Feather name="message-square" size={12} color="rgba(255,255,255,0.7)" />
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
  // ── Top row ─────────────────────────────────────────────────────────────
  topRow: {
    flexDirection:  'row',
    alignItems:     'flex-start',
    justifyContent: 'space-between',
    marginBottom:   T.space.md,
  },
  topLeft: { flex: 1, marginRight: T.space.sm },

  typeBadge: {
    backgroundColor:   'rgba(0,0,0,0.25)',
    borderRadius:      T.radius.sm,
    paddingHorizontal: 10,
    paddingVertical:   4,
    alignSelf:         'flex-start',
    marginBottom:      8,
  },
  typeBadgeText: {
    fontSize:      11,
    fontWeight:    '700',
    fontFamily:    'Inter_700Bold',
    color:         T.colors.white,
    letterSpacing: 0.8,
  },
  title: {
    fontSize:   18,
    fontWeight: '700',
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
    lineHeight: 24,
  },

  chip: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               5,
    backgroundColor:   'rgba(0,0,0,0.3)',
    borderRadius:      T.radius.full,
    paddingHorizontal: 12,
    paddingVertical:   6,
  },
  chipText: {
    fontSize:   13,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    color:      T.colors.white,
  },

  // ── Stats ────────────────────────────────────────────────────────────────
  statsRow: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius:    T.radius.md,
    padding:         T.space.md,
    marginBottom:    T.space.md,
  },
  statBlock: { flex: 1, alignItems: 'center' },
  statValue: {
    fontSize:   17,
    fontWeight: '700',
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  statLabel: {
    fontSize:      10,
    fontFamily:    'Inter_700Bold',
    color:         'rgba(255,255,255,0.7)',
    marginTop:     2,
    letterSpacing: 0.5,
  },
  statDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.2)' },

  // ── Coach note ───────────────────────────────────────────────────────────
  note: {
    flexDirection: 'row',
    alignItems:    'flex-start',
    gap:           8,
  },
  noteText: {
    flex:       1,
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.8)',
    lineHeight: 18,
  },

  // ── Rest ─────────────────────────────────────────────────────────────────
  restRow:  { flexDirection: 'row', alignItems: 'center', gap: T.space.md },
  restText: {
    flex:       1,
    fontSize:   14,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.7)',
    lineHeight: 20,
  },
});
