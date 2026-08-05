/**
 * StatusBadge — yellow status indicator.
 *
 * Rules:
 *   • Always yellow background (or yellow dot for inline status).
 *   • Never green, never any other colour.
 *   • Use for: TODAY, Online, Notification count, Achievement unlocked.
 *
 * Variants:
 *   • Pill (default) — yellow background with black text
 *   • Dot — small yellow circle + yellow text (for "Online" inline indicators)
 */
import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { T } from '@/constants/theme';

interface StatusBadgeProps {
  label:  string;
  /** Render as a small dot + text — for live/online indicators */
  dot?:   boolean;
  style?: ViewStyle;
}

export function StatusBadge({ label, dot = false, style }: StatusBadgeProps) {
  if (dot) {
    return (
      <View style={[s.dotRow, style]}>
        <View style={s.dot} />
        <Text style={s.dotText}>{label}</Text>
      </View>
    );
  }

  return (
    <View style={[s.pill, style]}>
      <Text style={s.pillText}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  pill: {
    backgroundColor:   T.colors.yellow,
    borderRadius:      T.radius.full,
    paddingHorizontal: T.space.md,
    paddingVertical:   T.space.xs,
    alignSelf:         'flex-start',
  },
  pillText: {
    fontSize:      11,
    fontWeight:    '800',
    fontFamily:    'Inter_700Bold',
    color:         T.colors.black,
    letterSpacing: 1.8,
  },

  dotRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           5,
  },
  dot: {
    width:           7,
    height:          7,
    borderRadius:    4,
    backgroundColor: T.colors.yellow,
  },
  dotText: {
    fontSize:   12,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    color:      T.colors.yellow,
  },
});
