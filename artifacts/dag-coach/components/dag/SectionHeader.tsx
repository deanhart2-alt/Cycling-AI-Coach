/**
 * SectionHeader — uppercase muted section label.
 *
 * Lower weight (600 not 700) so it guides the eye without competing with
 * card titles. Add marginTop to the parent for section-level vertical rhythm.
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
    marginBottom: T.space.md,   // 16pt below the header
  },
});
