/**
 * HeroCard — gradient hero container.
 *
 * Rules:
 *   • Only ONE HeroCard may appear per screen.
 *   • Uses the full DAG gradient (pink → orange → yellow).
 *   • Pass muted=true for completed / inactive hero states (dark gradient).
 */
import React, { ReactNode } from 'react';
import { View, TouchableOpacity, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { T } from '@/constants/theme';

interface HeroCardProps {
  children: ReactNode;
  onPress?:  () => void;
  style?:    ViewStyle;
  /** Render a muted dark gradient instead — for completed / rest states */
  muted?: boolean;
}

export function HeroCard({ children, onPress, style, muted = false }: HeroCardProps) {
  const gradColors = (muted
    ? ['#2A2A2A', '#1E1E1E']
    : T.colors.gradient) as [string, string, ...string[]];

  const inner = (
    <LinearGradient
      colors={gradColors}
      start={T.colors.gradientStart}
      end={T.colors.gradientEnd}
      style={[cardStyle, style]}
    >
      {children}
    </LinearGradient>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={wrapStyle}>
        {inner}
      </TouchableOpacity>
    );
  }

  return <View style={wrapStyle}>{inner}</View>;
}

const wrapStyle: ViewStyle = {
  borderRadius:  T.radius.xl,
  marginBottom:  T.space.md,
  shadowColor:   T.shadow.hero.shadowColor,
  shadowOffset:  T.shadow.hero.shadowOffset,
  shadowOpacity: T.shadow.hero.shadowOpacity,
  shadowRadius:  T.shadow.hero.shadowRadius,
  elevation:     T.shadow.hero.elevation,
};

const cardStyle: ViewStyle = {
  borderRadius: T.radius.xl,
  padding:      T.space.lg,
  overflow:     'hidden',
};
