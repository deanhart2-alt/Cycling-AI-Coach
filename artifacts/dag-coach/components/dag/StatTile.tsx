/**
 * StatTile — compact metric tile (value + label) on orange surface.
 * Typically rendered 3-across in a flex row.
 */
import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { T } from '@/constants/theme';

interface StatTileProps {
  value: string;
  label: string;
  style?: ViewStyle;
}

export function StatTile({ value, label, style }: StatTileProps) {
  return (
    <View style={[s.tile, style]}>
      <Text style={s.value}>{value}</Text>
      <Text style={s.label}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  tile: {
    flex:              1,
    backgroundColor:   T.colors.surface,
    borderRadius:      T.radius.lg,
    paddingVertical:   T.space.lg,
    paddingHorizontal: T.space.sm,
    alignItems:        'center',
    shadowColor:       T.shadow.card.shadowColor,
    shadowOffset:      T.shadow.card.shadowOffset,
    shadowOpacity:     T.shadow.card.shadowOpacity,
    shadowRadius:      T.shadow.card.shadowRadius,
    elevation:         T.shadow.card.elevation,
  },
  value: {
    fontSize:   22,
    fontWeight: '700',
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  label: {
    fontSize:      10,
    fontFamily:    'Inter_700Bold',
    fontWeight:    '700',
    letterSpacing: 0.8,
    color:         T.colors.textMuted,
    marginTop:     4,
    textAlign:     'center',
  },
});
