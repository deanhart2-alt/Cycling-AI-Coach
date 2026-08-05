/**
 * StandardCard — the default dark orange surface card.
 *
 * Rules:
 *   • Dark surface, no borders — elevation separates it from the background.
 *   • 90 % of all non-hero content uses this.
 *   • Scales to 97 % on press for tactile feedback.
 */
import React, { ReactNode, useRef } from 'react';
import { View, TouchableOpacity, ViewStyle, Animated } from 'react-native';
import { T } from '@/constants/theme';

interface StandardCardProps {
  children:  ReactNode;
  onPress?:  () => void;
  style?:    ViewStyle;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export function StandardCard({ children, onPress, style }: StandardCardProps) {
  const pressAnim = useRef(new Animated.Value(1)).current;

  function pressIn() {
    Animated.spring(pressAnim, {
      toValue: 0.97, useNativeDriver: true, speed: 60, bounciness: 0,
    }).start();
  }
  function pressOut() {
    Animated.spring(pressAnim, {
      toValue: 1, useNativeDriver: true, speed: 40, bounciness: 5,
    }).start();
  }

  const combined: ViewStyle = { ...baseStyle, ...(style ?? {}) };

  if (onPress) {
    return (
      <AnimatedTouchable
        style={[combined, { transform: [{ scale: pressAnim }] }]}
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        activeOpacity={1}
      >
        {children}
      </AnimatedTouchable>
    );
  }

  return <View style={combined}>{children}</View>;
}

const baseStyle: ViewStyle = {
  backgroundColor: T.colors.surface,
  borderRadius:    T.radius.lg,
  padding:         T.space.lg,
  marginBottom:    T.space.sm,
  shadowColor:     T.shadow.card.shadowColor,
  shadowOffset:    T.shadow.card.shadowOffset,
  shadowOpacity:   T.shadow.card.shadowOpacity,
  shadowRadius:    T.shadow.card.shadowRadius,
  elevation:       T.shadow.card.elevation,
};
