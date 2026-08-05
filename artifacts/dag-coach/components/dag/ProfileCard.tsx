/**
 * ProfileCard — hero gradient card showing rider identity.
 *
 * Rules:
 *   • Uses HeroCard gradient styling.
 *   • Counts as the one HeroCard on the Settings screen.
 *   • Generous padding and a large avatar for premium feel.
 */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { T } from '@/constants/theme';

interface ProfileCardProps {
  name:    string;
  goal:    string;
  onEdit?: () => void;
}

export function ProfileCard({ name, goal, onEdit }: ProfileCardProps) {
  const initial = name ? name.charAt(0).toUpperCase() : '?';

  return (
    <LinearGradient
      colors={T.colors.gradient as [string, string, ...string[]]}
      locations={T.colors.gradientLocations}
      start={T.colors.gradientStart}
      end={T.colors.gradientEnd}
      style={s.card}
    >
      <View style={s.avatar}>
        <Text style={s.avatarText}>{initial}</Text>
      </View>
      <View style={s.info}>
        <Text style={s.name}>{name}</Text>
        <Text style={s.goal}>{goal}</Text>
      </View>
      {onEdit ? (
        <TouchableOpacity style={s.editBtn} onPress={onEdit} hitSlop={12}>
          <Feather name="edit-2" size={15} color={T.colors.white} />
        </TouchableOpacity>
      ) : null}
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius:  T.radius.xl,
    padding:       T.space.lg,
    flexDirection: 'row',
    alignItems:    'center',
    gap:           T.space.md,
    marginBottom:  T.space.md,
    shadowColor:   T.shadow.hero.shadowColor,
    shadowOffset:  T.shadow.hero.shadowOffset,
    shadowOpacity: T.shadow.hero.shadowOpacity,
    shadowRadius:  T.shadow.hero.shadowRadius,
    elevation:     T.shadow.hero.elevation,
  },
  avatar: {
    width:           58,
    height:          58,
    borderRadius:    29,
    backgroundColor: 'rgba(0,0,0,0.28)',
    alignItems:      'center',
    justifyContent:  'center',
  },
  avatarText: {
    fontSize:   24,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  info: { flex: 1 },
  name: {
    fontSize:   18,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
    lineHeight: 24,
  },
  goal: {
    fontSize:   13,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.78)',
    marginTop:  3,
    lineHeight: 18,
  },
  editBtn: {
    width:           38,
    height:          38,
    borderRadius:    19,
    backgroundColor: 'rgba(0,0,0,0.22)',
    alignItems:      'center',
    justifyContent:  'center',
  },
});
