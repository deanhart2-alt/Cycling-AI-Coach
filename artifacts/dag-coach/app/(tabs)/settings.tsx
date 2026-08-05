import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Platform, Switch, Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useTheme } from '@/context/ThemeContext';
import { useApp } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';
import { D } from '@/constants/design';

const APP_VERSION = '1.0.0 Beta';

const GOAL_LABELS: Record<string, string> = {
  wellbeing:  'Mental wellbeing',
  fitness:    'General fitness',
  weightloss: 'Lose weight',
  faster:     'Get faster',
  sportive:   'First sportive',
  race:       'Race preparation',
  return:     'Return after time away',
};

export default function SettingsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, logout, completedRides, workouts } = useApp();
  const { themeMode, setThemeMode, units, setUnits } = useTheme();
  const s = makeStyles(c, insets);

  const isDark = themeMode !== 'light';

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

  function handleContactSupport() {
    const email = 'support@dagcoach.app';
    const subject = 'DAG Coach Support';
    const url = `mailto:${email}?subject=${encodeURIComponent(subject)}`;
    Linking.canOpenURL(url).then(can => {
      if (can) {
        Linking.openURL(url);
      } else {
        Alert.alert('Contact Support', `Email us at:\n${email}`);
      }
    });
  }

  function handlePrivacyPolicy() {
    Alert.alert(
      'Privacy Policy',
      'DAG Coach is built with your privacy in mind.\n\n' +
      '• All your data — profile, workouts, ride history, and chat — stays entirely on your device.\n\n' +
      '• Nothing is sent to any external server.\n\n' +
      '• We do not collect analytics, usage data, or any personal information.\n\n' +
      '• Signing out permanently deletes all data from your device.\n\n' +
      'If you have questions, contact us at support@dagcoach.app.',
      [{ text: 'Close', style: 'cancel' }]
    );
  }

  function toggleDarkMode(value: boolean) {
    Haptics.selectionAsync();
    setThemeMode(value ? 'dark' : 'light');
  }

  function toggleUnits(value: string) {
    Haptics.selectionAsync();
    setUnits(value as 'metric' | 'imperial');
  }

  const totalRides = completedRides.length;
  const totalLoad  = workouts
    .filter(w => completedRides.some(r => r.workoutId === w.id))
    .reduce((sum, w) => sum + w.tss, 0);

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <Text style={s.screenTitle}>Settings</Text>

      {/* ── Profile card ── */}
      {profile && (
        <View style={s.profileCard}>
          <View style={s.avatar}>
            <Text style={s.avatarText}>{profile.name.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={s.profileInfo}>
            <Text style={s.profileName}>{profile.name}</Text>
            <Text style={s.profileGoal}>{GOAL_LABELS[profile.goal] ?? 'Cycling coach'}</Text>
          </View>
          <TouchableOpacity
            style={s.editBtn}
            onPress={() => router.push('/rider-profile')}
            hitSlop={8}
          >
            <Feather name="edit-2" size={15} color={c.primary} />
          </TouchableOpacity>
        </View>
      )}

      {/* ── Stats ── */}
      {profile && (
        <View style={s.statsRow}>
          <View style={s.statBox}>
            <Text style={s.statValue}>{profile.ftp}w</Text>
            <Text style={s.statLabel}>Base Power</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statBox}>
            <Text style={s.statValue}>{totalRides}</Text>
            <Text style={s.statLabel}>Rides Done</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statBox}>
            <Text style={s.statValue}>{totalLoad}</Text>
            <Text style={s.statLabel}>Total Load</Text>
          </View>
        </View>
      )}

      {/* ── Plan summary ── */}
      {profile && (
        <>
          <Text style={s.sectionLabel}>YOUR PLAN</Text>
          <View style={s.infoCard}>
            <InfoRow label="Goal"           value={GOAL_LABELS[profile.goal] ?? profile.goal} colors={c} />
            <InfoRow label="Weekly hours"   value={`${profile.weeklyHours}h`} colors={c} />
            <InfoRow label="Training days"  value={`${profile.daysAvailable.length} days`} colors={c} last />
          </View>
        </>
      )}

      {/* ── Training ── */}
      <Text style={s.sectionLabel}>TRAINING</Text>
      <View style={s.section}>
        <SettingRow
          icon="user"
          label="Update my profile"
          sub="Edit your goal, availability and power"
          onPress={() => router.push('/rider-profile')}
          colors={c}
          showChevron
        />
      </View>

      {/* ── Preferences ── */}
      <Text style={s.sectionLabel}>PREFERENCES</Text>
      <View style={s.section}>
        <View style={s.preferenceRow}>
          <View style={s.prefLeft}>
            <Feather name="moon" size={17} color={c.primary} />
            <View style={s.prefText}>
              <Text style={s.prefLabel}>Dark mode</Text>
              <Text style={s.prefSub}>Easier on the eyes during early rides</Text>
            </View>
          </View>
          <Switch
            value={isDark}
            onValueChange={toggleDarkMode}
            trackColor={{ true: c.primary, false: c.border }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={[s.preferenceRow, s.prefLast]}>
          <View style={s.prefLeft}>
            <Feather name="sliders" size={17} color={c.primary} />
            <View style={s.prefText}>
              <Text style={s.prefLabel}>Units</Text>
              <Text style={s.prefSub}>Weight and distance</Text>
            </View>
          </View>
          <View style={s.unitToggle}>
            {(['metric', 'imperial'] as const).map(u => (
              <TouchableOpacity
                key={u}
                style={[s.unitBtn, units === u && s.unitBtnActive]}
                onPress={() => toggleUnits(u)}
                activeOpacity={0.75}
              >
                <Text style={[s.unitBtnText, units === u && s.unitBtnTextActive]}>
                  {u === 'metric' ? 'Metric' : 'Imperial'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* ── Support ── */}
      <Text style={s.sectionLabel}>SUPPORT</Text>
      <View style={s.section}>
        <SettingRow
          icon="mail"
          label="Contact Support"
          sub="Get help with the app or your training"
          onPress={handleContactSupport}
          colors={c}
          showChevron
        />
        <SettingRow
          icon="shield"
          label="Privacy Policy"
          sub="How we handle your data"
          onPress={handlePrivacyPolicy}
          colors={c}
          showChevron
          last
        />
      </View>

      {/* ── App ── */}
      <Text style={s.sectionLabel}>APP</Text>
      <View style={s.section}>
        <View style={s.versionRow}>
          <Feather name="info" size={17} color={c.mutedForeground} />
          <View style={s.prefText}>
            <Text style={s.prefLabel}>DAG Coach</Text>
            <Text style={s.prefSub}>Version {APP_VERSION}</Text>
          </View>
        </View>
      </View>

      {/* ── Sign Out ── */}
      <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
        <Feather name="log-out" size={16} color={c.destructive} />
        <Text style={s.logoutText}>Sign Out</Text>
      </TouchableOpacity>

      <View style={{ height: 20 }} />
    </ScrollView>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────

function SettingRow({ icon, label, sub, onPress, colors: c, showChevron, last }: {
  icon: string;
  label: string;
  sub?: string;
  onPress?: () => void;
  colors: ReturnType<typeof useColors>;
  showChevron?: boolean;
  last?: boolean;
}) {
  return (
    <TouchableOpacity
      style={{
        flexDirection: 'row', alignItems: 'center',
        paddingVertical: 14, paddingHorizontal: 16,
        borderBottomWidth: last ? 0 : 1, borderBottomColor: c.border,
        gap: 14,
      }}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <Feather name={icon as any} size={17} color={c.primary} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, color: c.foreground, fontFamily: 'Inter_500Medium', fontWeight: '500' as const }}>
          {label}
        </Text>
        {sub && (
          <Text style={{ fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_400Regular', marginTop: 1 }}>
            {sub}
          </Text>
        )}
      </View>
      {showChevron && <Feather name="chevron-right" size={15} color={c.mutedForeground} />}
    </TouchableOpacity>
  );
}

function InfoRow({ label, value, colors: c, last }: {
  label: string; value: string; colors: ReturnType<typeof useColors>; last?: boolean;
}) {
  return (
    <View style={{
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingVertical: 12, paddingHorizontal: 16,
      borderBottomWidth: last ? 0 : 1, borderBottomColor: c.border,
    }}>
      <Text style={{ fontSize: 14, color: c.mutedForeground, fontFamily: 'Inter_400Regular' }}>
        {label}
      </Text>
      <Text style={{ fontSize: 14, color: c.foreground, fontFamily: 'Inter_500Medium', fontWeight: '500' as const }}>
        {value}
      </Text>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────

function makeStyles(c: ReturnType<typeof useColors>, insets: any) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: c.background },
    content: {
      paddingHorizontal: 20,
      paddingTop: Platform.OS === 'web' ? 80 : insets.top + 20,
      paddingBottom: Platform.OS === 'web' ? 34 + 84 : insets.bottom + 100,
    },
    screenTitle: {
      fontSize: 26, fontWeight: '700' as const, color: c.foreground,
      fontFamily: 'Inter_700Bold', marginBottom: 24,
    },

    // Profile card
    profileCard: {
      flexDirection: 'row' as const, alignItems: 'center' as const,
      backgroundColor: c.card, borderRadius: D.radius.xl, padding: D.cardPad,
      marginBottom: 12, borderWidth: 1, borderColor: c.border, gap: 14,
    },
    avatar: {
      width: 52, height: 52, borderRadius: 26,
      backgroundColor: c.primary, alignItems: 'center' as const, justifyContent: 'center' as const,
    },
    avatarText: {
      fontSize: 22, fontWeight: '700' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold',
    },
    profileInfo: { flex: 1 },
    profileName: {
      fontSize: 17, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold',
    },
    profileGoal: {
      fontSize: 13, color: c.mutedForeground, marginTop: 2, fontFamily: 'Inter_400Regular',
    },
    editBtn: {
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: c.primary + '18',
      alignItems: 'center' as const, justifyContent: 'center' as const,
    },

    // Stats — unified paddingVertical via D.statRowPad
    statsRow: {
      flexDirection: 'row' as const, backgroundColor: c.card, borderRadius: D.radius.lg,
      marginBottom: D.sectionGap, borderWidth: 1, borderColor: c.border, paddingVertical: D.statRowPad,
    },
    statBox:    { flex: 1, alignItems: 'center' as const },
    statValue:  { fontSize: 20, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold' },
    statLabel:  { fontSize: 11, color: c.mutedForeground, marginTop: 2, fontFamily: 'Inter_500Medium' },
    statDivider:{ width: 1, backgroundColor: c.border },

    // Section labels — unified via D.sectionLabel
    sectionLabel: {
      ...D.sectionLabel,
      color: c.mutedForeground,
    },
    section: {
      backgroundColor: c.card, borderRadius: D.radius.lg,
      borderWidth: 1, borderColor: c.border, overflow: 'hidden' as const, marginBottom: 24,
    },
    infoCard: {
      backgroundColor: c.card, borderRadius: D.radius.lg,
      borderWidth: 1, borderColor: c.border, overflow: 'hidden' as const, marginBottom: 24,
    },

    // Preferences
    preferenceRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    prefLast: {
      borderBottomWidth: 0,
    },
    prefLeft: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 14,
      flex: 1,
    },
    prefText: { flex: 1 },
    prefLabel: {
      fontSize: 15, color: c.foreground, fontFamily: 'Inter_500Medium', fontWeight: '500' as const,
    },
    prefSub: {
      fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_400Regular', marginTop: 1,
    },

    // Units segmented control
    unitToggle: {
      flexDirection: 'row' as const,
      borderRadius: D.radius.sm, overflow: 'hidden' as const,
      borderWidth: 1, borderColor: c.border,
    },
    unitBtn: {
      paddingHorizontal: 10, paddingVertical: 6,
      backgroundColor: c.secondary,
    },
    unitBtnActive: { backgroundColor: c.primary },
    unitBtnText: {
      fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_500Medium',
    },
    unitBtnTextActive: {
      color: '#FFFFFF', fontWeight: '600' as const,
    },

    // Version row
    versionRow: {
      flexDirection: 'row' as const, alignItems: 'center' as const,
      paddingVertical: 14, paddingHorizontal: 16, gap: 14,
    },

    // Sign out
    logoutBtn: {
      flexDirection: 'row' as const, alignItems: 'center' as const,
      justifyContent: 'center' as const, gap: 8,
      paddingVertical: 18, borderRadius: D.radius.lg,
      borderWidth: 1, borderColor: c.destructive + '44',
      backgroundColor: c.destructive + '11', marginTop: 8,
    },
    logoutText: {
      fontSize: 15, color: c.destructive, fontFamily: 'Inter_600SemiBold', fontWeight: '600' as const,
    },
  });
}
