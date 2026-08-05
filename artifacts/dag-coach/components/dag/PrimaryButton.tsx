/**
 * PrimaryButton — solid pink CTA.
 *
 * Rules:
 *   • Pink background, white text.
 *   • Larger tap target (60 pt height).
 *   • Slight elevation through shadow.
 *   • Haptic feedback on press.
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

export function PrimaryButton({
  label, onPress, disabled, loading, style,
}: PrimaryButtonProps) {
  async function handlePress() {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  }

  return (
    <TouchableOpacity
      style={[s.btn, (disabled || loading) && s.disabled, style]}
      onPress={handlePress}
      disabled={disabled || loading}
      activeOpacity={0.82}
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
    borderRadius:    T.radius.xl,     // fully rounded — more modern than lg
    height:          60,              // generous tap target
    alignItems:      'center',
    justifyContent:  'center',
    shadowColor:     T.colors.pink,
    shadowOffset:    { width: 0, height: 8 },
    shadowOpacity:   0.35,
    shadowRadius:    16,
    elevation:       8,
  },
  disabled: { opacity: 0.45 },
  label: {
    fontSize:      16,
    fontWeight:    '600' as const,
    fontFamily:    'Inter_600SemiBold',
    color:         T.colors.white,
    letterSpacing: 0.2,
  },
});
