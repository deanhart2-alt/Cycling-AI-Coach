/**
 * StandardCard — the default dark orange surface card.
 *
 * Rules:
 *   • Dark surface — no visible borders.
 *   • Used for 90 % of all non-hero content blocks.
 *   • Pass onPress to make it a touchable row.
 */
import React, { ReactNode } from 'react';
import { View, TouchableOpacity, ViewStyle } from 'react-native';
import { T } from '@/constants/theme';

interface StandardCardProps {
  children:  ReactNode;
  onPress?:  () => void;
  style?:    ViewStyle;
}

export function StandardCard({ children, onPress, style }: StandardCardProps) {
  const combined: ViewStyle = { ...baseStyle, ...(style ?? {}) };

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.78} style={combined}>
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={combined}>{children}</View>;
}

const baseStyle: ViewStyle = {
  backgroundColor: T.colors.surface,
  borderRadius:    T.radius.lg,
  padding:         T.space.md,
  shadowColor:     T.shadow.card.shadowColor,
  shadowOffset:    T.shadow.card.shadowOffset,
  shadowOpacity:   T.shadow.card.shadowOpacity,
  shadowRadius:    T.shadow.card.shadowRadius,
  elevation:       T.shadow.card.elevation,
};
