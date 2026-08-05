/**
 * SecondaryButton — dark surface with orange text accent.
 *
 * Use for non-destructive secondary actions (e.g. Sign Out, Cancel, Skip).
 * Never make it pink — pink is reserved for primary interactive actions.
 */
import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { T } from '@/constants/theme';

interface SecondaryButtonProps {
  label:   string;
  onPress: () => void;
  icon?:   string;
  style?:  ViewStyle;
}

export function SecondaryButton({ label, onPress, icon, style }: SecondaryButtonProps) {
  return (
    <TouchableOpacity style={[s.btn, style]} onPress={onPress} activeOpacity={0.78}>
      {icon ? <Feather name={icon as any} size={16} color={T.colors.orange} /> : null}
      <Text style={s.label}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  btn: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             8,
    backgroundColor: T.colors.surface,
    borderRadius:    T.radius.lg,
    height:          52,
  },
  label: {
    fontSize:   16,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    color:      T.colors.orange,
  },
});
