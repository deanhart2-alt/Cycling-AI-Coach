/**
 * SecondaryButton — dark surface with orange accent text.
 *
 * Use for non-destructive secondary actions (Sign Out, Cancel, Skip).
 * Pink is reserved for primary interactive actions.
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
    <TouchableOpacity style={[s.btn, style]} onPress={onPress} activeOpacity={0.75}>
      {icon ? (
        <Feather name={icon as any} size={16} color={T.colors.orange} />
      ) : null}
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
    borderRadius:    T.radius.xl,
    height:          56,
    shadowColor:     T.shadow.card.shadowColor,
    shadowOffset:    T.shadow.card.shadowOffset,
    shadowOpacity:   T.shadow.card.shadowOpacity,
    shadowRadius:    T.shadow.card.shadowRadius,
    elevation:       T.shadow.card.elevation,
  },
  label: {
    fontSize:   15,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
    color:      T.colors.orange,
  },
});
