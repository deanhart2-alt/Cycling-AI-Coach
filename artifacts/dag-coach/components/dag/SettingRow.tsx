/**
 * SettingRow — a single row inside a settings section.
 *
 * Renders: [icon box] [label + sub] [right slot] [chevron?]
 * Wrap multiple SettingRows inside a StandardCard for a grouped section.
 *
 * Icon always white on orange-tinted surface — never grey.
 * Icon box is 40×40 for a comfortable tap target.
 */
import React, { ReactNode } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { T } from '@/constants/theme';

interface SettingRowProps {
  icon:         string;
  label:        string;
  sub?:         string;
  onPress?:     () => void;
  showChevron?: boolean;
  /** Suppress bottom divider on the last row in a group */
  last?:        boolean;
  /** Custom element on the right (e.g. Switch) */
  right?:       ReactNode;
}

export function SettingRow({
  icon, label, sub, onPress, showChevron, last, right,
}: SettingRowProps) {
  const Row = onPress ? TouchableOpacity : View;

  return (
    <Row
      style={[s.row, !last && s.divider]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={s.iconBox}>
        <Feather name={icon as any} size={16} color={T.colors.white} />
      </View>
      <View style={s.labels}>
        <Text style={s.label}>{label}</Text>
        {sub ? <Text style={s.sub}>{sub}</Text> : null}
      </View>
      {right ?? null}
      {showChevron ? (
        <Feather name="chevron-right" size={16} color={T.colors.textDim} />
      ) : null}
    </Row>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection:   'row',
    alignItems:      'center',
    paddingVertical: T.space.md,
    gap:             T.space.md,
  },
  divider: {
    borderBottomWidth:  StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  iconBox: {
    width:           40,
    height:          40,
    borderRadius:    T.radius.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',  // frosted white on orange surface
    alignItems:      'center',
    justifyContent:  'center',
  },
  labels:  { flex: 1 },
  label: {
    fontSize:   15,
    fontFamily: 'Inter_500Medium',
    fontWeight: '500' as const,
    color:      T.colors.white,
    lineHeight: 20,
  },
  sub: {
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    color:      T.colors.textMuted,
    marginTop:  2,
    lineHeight: 16,
  },
});
