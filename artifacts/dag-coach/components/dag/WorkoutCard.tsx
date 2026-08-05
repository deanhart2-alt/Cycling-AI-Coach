/**
 * WorkoutCard — Today's Ride hero card. REBUILT FROM SCRATCH.
 *
 * The LinearGradient IS the card — no wrapper backgroundColor, no opacity,
 * no overlay, no token indirection, no HeroCard dependency.
 *
 * Active gradient:  #FF00A8 → #FF7A00 → #FFD400  (left to right, hardcoded)
 * Muted (done/rest): #1A1A1A solid, no gradient.
 *
 * heroCard style: borderRadius + padding + margin + overflow ONLY.
 * No backgroundColor. No opacity. No color values.
 */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { typeLabel, formatDuration } from './helpers';
import type { Workout } from '@/context/AppContext';

// ── Exact brand values — hardcoded, zero token dependency ─────────────────────
const PINK   = '#FF00A8';
const ORANGE = '#FF7A00';
const YELLOW = '#FFD400';
const WHITE  = '#FFFFFF';

const GRAD_COLORS:    [string, string, string] = [PINK, ORANGE, YELLOW];
const GRAD_LOCATIONS: [number, number, number] = [0, 0.52, 1];
const GRAD_START = { x: 0, y: 0.5 };
const GRAD_END   = { x: 1, y: 0.5 };

// ── Types ─────────────────────────────────────────────────────────────────────

interface WorkoutCardProps {
  workout:  Workout | null;
  isToday?: boolean;
  isDone?:  boolean;
  onPress?: () => void;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function WorkoutCard({ workout, isDone = false, onPress }: WorkoutCardProps) {

  // ── Rest day / no workout — dark card, no gradient ─────────────────────────
  if (!workout || workout.type === 'rest') {
    return (
      <View style={s.mutedCard}>
        <View style={s.restRow}>
          <Feather name="moon" size={20} color="rgba(255,255,255,0.45)" />
          <Text style={s.restText}>
            {workout?.coachNotes ?? 'Rest day — your body is adapting'}
          </Text>
        </View>
      </View>
    );
  }

  // ── Completed ride — muted dark card, no gradient ──────────────────────────
  if (isDone) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={s.mutedCard}>
        <WorkoutContent workout={workout} isDone />
      </TouchableOpacity>
    );
  }

  // ── Active workout — LinearGradient IS the card background ─────────────────
  // No wrapper View with backgroundColor. LinearGradient renders directly.
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.88}>
      <LinearGradient
        colors={GRAD_COLORS}
        locations={GRAD_LOCATIONS}
        start={GRAD_START}
        end={GRAD_END}
        style={s.heroCard}
      >
        <WorkoutContent workout={workout} isDone={false} />
      </LinearGradient>
    </TouchableOpacity>
  );
}

// ── Inner content ─────────────────────────────────────────────────────────────

function WorkoutContent({ workout, isDone }: { workout: Workout; isDone: boolean }) {
  return (
    <>
      {/* Type badge + title */}
      <View style={s.topRow}>
        <View style={s.topLeft}>
          <View style={s.typeBadge}>
            <Text style={s.typeBadgeText}>{typeLabel(workout.type)}</Text>
          </View>
          <Text style={s.title}>{workout.title}</Text>
        </View>
        <View style={s.chip}>
          {isDone
            ? <Feather name="check" size={14} color={WHITE} />
            : <Feather name="play"  size={13} color={WHITE} />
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
    </>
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

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({

  // heroCard: LAYOUT ONLY — no backgroundColor, no opacity, no color values.
  // The LinearGradient provides the background. Adding backgroundColor here
  // would paint over the gradient. Do not add it.
  heroCard: {
    borderRadius: 20,
    padding:      24,
    marginBottom: 8,
    overflow:     'hidden',
  },

  // mutedCard: dark grey for rest/done states. Separate from heroCard.
  mutedCard: {
    borderRadius:    20,
    padding:         24,
    marginBottom:    8,
    overflow:        'hidden',
    backgroundColor: '#1A1A1A',
  },

  // ── Top row ────────────────────────────────────────────────────────────────
  topRow: {
    flexDirection:  'row',
    alignItems:     'flex-start',
    justifyContent: 'space-between',
    marginBottom:   16,
  },
  topLeft: { flex: 1, marginRight: 8 },

  typeBadge: {
    backgroundColor:   'rgba(255,255,255,0.22)',
    borderRadius:      12,
    paddingHorizontal: 8,
    paddingVertical:   4,
    alignSelf:         'flex-start',
    marginBottom:      8,
  },
  typeBadgeText: {
    fontSize:      11,
    fontWeight:    '600' as const,
    fontFamily:    'Inter_600SemiBold',
    color:         WHITE,
    letterSpacing: 0.8,
  },
  title: {
    fontSize:   20,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      WHITE,
    lineHeight: 26,
  },

  chip: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               4,
    backgroundColor:   'rgba(255,255,255,0.22)',
    borderRadius:      999,
    paddingHorizontal: 16,
    paddingVertical:   6,
  },
  chipText: {
    fontSize:   13,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
    color:      WHITE,
  },

  // ── Stats strip ────────────────────────────────────────────────────────────
  statsRow: {
    flexDirection:   'row',
    alignItems:      'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius:    16,
    padding:         16,
    marginBottom:    16,
  },
  statBlock: { flex: 1, alignItems: 'center' },
  statValue: {
    fontSize:   18,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      WHITE,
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

  // ── Coach note ─────────────────────────────────────────────────────────────
  note: {
    flexDirection: 'row',
    alignItems:    'flex-start',
    gap:           8,
  },
  noteText: {
    flex:       1,
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.75)',
    lineHeight: 18,
  },

  // ── Rest day ───────────────────────────────────────────────────────────────
  restRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           16,
  },
  restText: {
    flex:       1,
    fontSize:   14,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.7)',
    lineHeight: 20,
  },
});
