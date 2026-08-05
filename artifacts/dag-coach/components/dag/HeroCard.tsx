/**
 * HeroCard — gradient hero container.
 *
 * Rules:
 *   • Only ONE HeroCard may appear per screen.
 *   • Uses the full DAG gradient (pink → orange → yellow).
 *   • Animates in on mount (fade + subtle slide).
 *   • Scales to 97 % on press for tactile feedback.
 *   • Pass muted=true for completed / inactive states (dark gradient).
 */
import React, { ReactNode, useRef, useEffect } from 'react';
import {
  View, TouchableOpacity, ViewStyle, Animated, Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { T } from '@/constants/theme';

interface HeroCardProps {
  children: ReactNode;
  onPress?: () => void;
  style?:   ViewStyle;
  /** Dark gradient for completed / rest states */
  muted?: boolean;
}

export function HeroCard({ children, onPress, style, muted = false }: HeroCardProps) {
  const mountAnim = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;

  // Animate in on mount
  useEffect(() => {
    Animated.timing(mountAnim, {
      toValue:         1,
      duration:        380,
      delay:           60,
      easing:          Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, []);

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

  // Hardcoded brand colours — do NOT pull from tokens to avoid stale-bundle mismatches.
  // Pink → Orange → Yellow, left-to-right. No extra stops. No red.
  const GRAD_COLORS: [string, string, string]   = ['#FF008C', '#FF7A00', '#FFD400'];
  const GRAD_LOCATIONS: [number, number, number] = [0, 0.55, 1];
  const MUTED_COLORS: [string, string]           = ['#282828', '#1E1E1E'];

  const gradColors    = muted ? MUTED_COLORS    : GRAD_COLORS;
  const gradLocations = muted ? undefined        : GRAD_LOCATIONS;

  const gradient = (
    <LinearGradient
      colors={gradColors}
      locations={gradLocations}
      start={{ x: 0, y: 0.5 }}
      end={{ x: 1, y: 0.5 }}
      style={[innerStyle, style]}
    >
      {children}
    </LinearGradient>
  );

  const animatedStyle = {
    opacity: mountAnim,
    transform: [
      {
        translateY: mountAnim.interpolate({
          inputRange: [0, 1], outputRange: [12, 0],
        }),
      },
      { scale: pressAnim },
    ],
  };

  if (onPress) {
    return (
      <Animated.View style={[outerStyle, animatedStyle]}>
        <TouchableOpacity
          onPress={onPress}
          onPressIn={pressIn}
          onPressOut={pressOut}
          activeOpacity={1}
          style={{ borderRadius: T.radius.xl }}
        >
          {gradient}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[outerStyle, animatedStyle]}>
      {gradient}
    </Animated.View>
  );
}

const outerStyle: ViewStyle = {
  borderRadius:  T.radius.xl,
  marginBottom:  T.space.md,
  shadowColor:   T.shadow.hero.shadowColor,
  shadowOffset:  T.shadow.hero.shadowOffset,
  shadowOpacity: T.shadow.hero.shadowOpacity,
  shadowRadius:  T.shadow.hero.shadowRadius,
  elevation:     T.shadow.hero.elevation,
};

const innerStyle: ViewStyle = {
  borderRadius: T.radius.xl,
  padding:      T.space.lg,
  overflow:     'hidden',
};
