/**
 * SectionHeader — uppercase muted section label.
 * Renders a Text element; wrap in a View to control spacing.
 */
import React from 'react';
import { Text, StyleSheet, TextStyle } from 'react-native';
import { T } from '@/constants/theme';

interface SectionHeaderProps {
  label:  string;
  style?: TextStyle;
}

export function SectionHeader({ label, style }: SectionHeaderProps) {
  return <Text style={[s.label, style]}>{label}</Text>;
}

const s = StyleSheet.create({
  label: {
    ...T.type.section,
    marginBottom: T.space.sm,
  },
});
