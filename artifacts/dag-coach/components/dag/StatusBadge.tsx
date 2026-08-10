/**
 * StatusBadge — yellow status indicator. Always yellow — never any other colour.
 *
 * Variants:
 *   Pill (default) — yellow background, black text — for TODAY, achievements
 *   Dot            — small yellow dot + yellow text — for Online / live status
 */
import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { T } from '@/constants/theme';

interface StatusBadgeProps {
  label:     string;
  dot?:      boolean;
  gradient?: boolean;
  style?:    ViewStyle;
}

export function StatusBadge({ label, dot = false, gradient = false, style }: StatusBadgeProps) {
  if (dot) {
    return (
      <View style={[s.dotRow, style]}>
        <View style={s.dot} />
        <Text style={s.dotText}>{label}</Text>
      </View>
    );
  }

  if (gradient) {
    return (
      <LinearGradient
        colors={['#FF007A', '#FF174D', '#FF6A00', '#FFD400']}
        locations={[0, 0.33, 0.66, 1.0]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[s.pill, style]}
      >
        <Text style={s.pillTextGradient}>{label}</Text>
      </LinearGradient>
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
    fontSize:      10,
    fontWeight:    '700' as const,
    fontFamily:    'Inter_700Bold',
    color:         T.colors.black,
    letterSpacing: 1.6,
  },
  pillTextGradient: {
    fontSize:      10,
    fontWeight:    '700' as const,
    fontFamily:    'Inter_700Bold',
    color:         T.colors.white,
    letterSpacing: 1.6,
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
    fontFamily: 'Inter_500Medium',
    fontWeight: '500' as const,
    color:      T.colors.yellow,
  },
});
