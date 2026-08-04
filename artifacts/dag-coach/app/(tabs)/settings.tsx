import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

const GOAL_LABELS: Record<string, string> = {
  wellbeing:  'Ride for mental wellbeing',
  fitness:    'General fitness',
  weightloss: 'Lose weight',
  faster:     'Get faster',
  sportive:   'Complete my first sportive',
  race:       'Race preparation',
  return:     'Return after injury or time away',
};

export default function SettingsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, logout, completedRides, workouts } = useApp();
  const s = makeStyles(c, insets);

  async function handleLogout() {
    Alert.alert(
      'Sign Out',
      'Signing out will remove your profile, plan, and ride history from this device. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            await logout();
          },
        },
      ]
    );
  }

  const ftpNum = parseInt(profile?.ftp ?? '0');
  const totalRides = completedRides.length;
  const totalTSS = workouts
    .filter(w => completedRides.some(r => r.workoutId === w.id))
    .reduce((sum, w) => sum + w.tss, 0);

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Text style={s.screenTitle}>Settings</Text>

      {/* Profile summary */}
      {profile && (
        <View style={s.profileCard}>
          <View style={s.profileAvatar}>
            <Text style={s.profileAvatarText}>{profile.name.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={s.profileInfo}>
            <Text style={s.profileName}>{profile.name}</Text>
            <Text style={s.profileMeta}>
              {[
                profile.trainingBackground
                  ? { new: 'New to structured training', recreational: 'Recreational rider', experienced: 'Experienced cyclist', returning: 'Returning after time away', competitive: 'Competitive cyclist' }[profile.trainingBackground] ?? profile.trainingBackground
                  : null,
                profile.sex && profile.sex !== 'Prefer not to say' ? profile.sex : null,
                profile.age ? `Age ${profile.age}` : null,
              ].filter(Boolean).join(' · ')}
            </Text>
          </View>
        </View>
      )}

      {/* Stats */}
      {profile && (
        <View style={s.statsRow}>
          <View style={s.statBox}>
            <Text style={s.statValue}>{profile.ftp}w</Text>
            <Text style={s.statLabel}>FTP</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statBox}>
            <Text style={s.statValue}>{totalRides}</Text>
            <Text style={s.statLabel}>Rides Done</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statBox}>
            <Text style={s.statValue}>{totalTSS}</Text>
            <Text style={s.statLabel}>Total Load</Text>
          </View>
        </View>
      )}

      {/* Profile section */}
      <Text style={s.sectionLabel}>TRAINING</Text>
      <View style={s.section}>
        <SettingRow
          icon="user"
          label="Update my profile"
          onPress={() => router.push('/rider-profile')}
          colors={c}
          showChevron
        />
        {profile && (
          <SettingRow
            icon="target"
            label={`Goal: ${GOAL_LABELS[profile.goal] ?? profile.goal ?? 'Not set'}`}
            onPress={() => router.push('/rider-profile')}
            colors={c}
            showChevron
          />
        )}
        {profile?.targetEvent ? (
          <SettingRow
            icon="flag"
            label={`Target: ${profile.targetEvent}`}
            onPress={() => router.push('/rider-profile')}
            colors={c}
            showChevron
          />
        ) : null}
      </View>

      {/* Preferences */}
      {profile && (
        <>
          <Text style={s.sectionLabel}>ABOUT YOUR PLAN</Text>
          <View style={s.infoCard}>
            <InfoRow label="Weekly hours" value={`${profile.weeklyHours}h`} colors={c} />
            <InfoRow label="Training days" value={`${profile.daysAvailable.length} days`} colors={c} />
            <InfoRow label="Indoor only" value={profile.indoorOnly ? 'Yes' : 'No'} colors={c} />
            <InfoRow label="Zwift user" value={profile.zwiftUser ? 'Yes' : 'No'} colors={c} last />
          </View>
        </>
      )}

      {/* App */}
      <Text style={s.sectionLabel}>APP</Text>
      <View style={s.section}>
        <SettingRow
          icon="info"
          label="About DAG Coach"
          colors={c}
          onPress={() => Alert.alert('DAG Coach', 'Version 1.0\nYour cycling coach for busy people.\n\nYour plan is built on-device from your FTP, goal, availability, and life context. Your data stays on this device.')}
        />
      </View>

      {/* Sign Out */}
      <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
        <Feather name="log-out" size={16} color={c.destructive} />
        <Text style={s.logoutText}>Sign Out</Text>
      </TouchableOpacity>

      <View style={{ height: 20 }} />
    </ScrollView>
  );
}

function SettingRow({ icon, label, onPress, colors: c, showChevron }: {
  icon: string; label: string; onPress?: () => void; colors: any; showChevron?: boolean;
}) {
  return (
    <TouchableOpacity
      style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: c.border }}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <Feather name={icon as any} size={18} color={c.primary} style={{ marginRight: 14 }} />
      <Text style={{ flex: 1, fontSize: 15, color: c.foreground, fontFamily: 'Inter_400Regular' }}>{label}</Text>
      {showChevron && <Feather name="chevron-right" size={16} color={c.mutedForeground} />}
    </TouchableOpacity>
  );
}

function InfoRow({ label, value, colors: c, last }: { label: string; value: string; colors: any; last?: boolean }) {
  return (
    <View style={{
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingVertical: 12, paddingHorizontal: 16,
      borderBottomWidth: last ? 0 : 1, borderBottomColor: c.border,
    }}>
      <Text style={{ fontSize: 14, color: c.mutedForeground, fontFamily: 'Inter_400Regular' }}>{label}</Text>
      <Text style={{ fontSize: 14, color: c.foreground, fontFamily: 'Inter_500Medium', fontWeight: '500' as const }}>{value}</Text>
    </View>
  );
}

function makeStyles(c: any, insets: any) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: c.background },
    content: {
      paddingHorizontal: 20,
      paddingTop: Platform.OS === 'web' ? 80 : insets.top + 20,
      paddingBottom: Platform.OS === 'web' ? 34 + 84 : insets.bottom + 100,
    },
    screenTitle: { fontSize: 26, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold', marginBottom: 24 },
    profileCard: {
      flexDirection: 'row', alignItems: 'center', backgroundColor: c.card,
      borderRadius: 16, padding: 20, marginBottom: 16,
      borderWidth: 1, borderColor: c.border, gap: 16,
    },
    profileAvatar: {
      width: 52, height: 52, borderRadius: 26,
      backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center',
    },
    profileAvatarText: { fontSize: 22, fontWeight: '700' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold' },
    profileInfo: { flex: 1 },
    profileName: { fontSize: 18, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold' },
    profileMeta: { fontSize: 13, color: c.mutedForeground, marginTop: 2, fontFamily: 'Inter_400Regular' },
    statsRow: {
      flexDirection: 'row', backgroundColor: c.card, borderRadius: 14,
      marginBottom: 28, borderWidth: 1, borderColor: c.border, paddingVertical: 18,
    },
    statBox: { flex: 1, alignItems: 'center' },
    statValue: { fontSize: 20, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold' },
    statLabel: { fontSize: 11, color: c.mutedForeground, marginTop: 2, fontFamily: 'Inter_500Medium' },
    statDivider: { width: 1, backgroundColor: c.border },
    sectionLabel: {
      fontSize: 11, fontWeight: '600' as const, color: c.mutedForeground,
      letterSpacing: 1.5, marginBottom: 12, fontFamily: 'Inter_600SemiBold',
    },
    section: {
      backgroundColor: c.card, borderRadius: 14,
      borderWidth: 1, borderColor: c.border, overflow: 'hidden', marginBottom: 24,
    },
    infoCard: {
      backgroundColor: c.card, borderRadius: 14,
      borderWidth: 1, borderColor: c.border, overflow: 'hidden', marginBottom: 24,
    },
    logoutBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      paddingVertical: 18, borderRadius: 14, borderWidth: 1, borderColor: c.destructive + '44',
      backgroundColor: c.destructive + '11', marginTop: 8,
    },
    logoutText: { fontSize: 15, color: c.destructive, fontFamily: 'Inter_500Medium', fontWeight: '500' as const },
  });
}
