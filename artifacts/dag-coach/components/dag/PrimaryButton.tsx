/**
 * PrimaryButton — solid pink CTA.
 *
 * Rules:
 *   • Pink background, white text.
 *   • Used for the single most important action on a screen.
 *   • Never use for destructive or secondary actions.
 */
import React from 'react';
import {
  TouchableOpacity, Text, ActivityIndicator, StyleSheet, ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { T } from '@/constants/theme';

interface PrimaryButtonProps {
  label:     string;
  onPress:   () => void;
  disabled?: boolean;
  loading?:  boolean;
  style?:    ViewStyle;
}

export function PrimaryButton({ label, onPress, disabled, loading, style }: PrimaryButtonProps) {
  async function handlePress() {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  }

  return (
    <TouchableOpacity
      style={[s.btn, (disabled || loading) && s.disabled, style]}
      onPress={handlePress}
      disabled={disabled || loading}
      activeOpacity={0.85}
    >
      {loading
        ? <ActivityIndicator color={T.colors.white} />
        : <Text style={s.label}>{label}</Text>
      }
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  btn: {
    backgroundColor: T.colors.pink,
    borderRadius:    T.radius.lg,
    height:          56,
    alignItems:      'center',
    justifyContent:  'center',
    shadowColor:     T.shadow.elevated.shadowColor,
    shadowOffset:    T.shadow.elevated.shadowOffset,
    shadowOpacity:   T.shadow.elevated.shadowOpacity,
    shadowRadius:    T.shadow.elevated.shadowRadius,
    elevation:       T.shadow.elevated.elevation,
  },
  disabled: { opacity: 0.5 },
  label: {
    fontSize:      17,
    fontWeight:    '700',
    fontFamily:    'Inter_700Bold',
    color:         T.colors.white,
    letterSpacing: 0.3,
  },
});
