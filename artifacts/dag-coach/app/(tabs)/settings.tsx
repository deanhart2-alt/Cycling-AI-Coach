import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Platform, Switch, Linking,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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

      {/* ── Profile card with gradient ── */}
      {profile && (
        <LinearGradient
          colors={[c.primary + '28', c.accent + '18', c.card]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.profileCard}
        >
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
        </LinearGradient>
      )}

      {/* ── Stats strip ── */}
      {profile && (
        <View style={s.statsRow}>
          <View style={s.statBox}>
            <Text style={[s.statValue, { color: c.accent }]}>{profile.ftp}w</Text>
            <Text style={s.statLabel}>Base Power</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statBox}>
            <Text style={[s.statValue, { color: c.primary }]}>{totalRides}</Text>
            <Text style={s.statLabel}>Rides Done</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statBox}>
            <Text style={[s.statValue, { color: c.success }]}>{totalLoad}</Text>
            <Text style={s.statLabel}>Total Load</Text>
          </View>
        </View>
      )}

      {/* ── Plan summary ── */}
      {profile && (
        <>
          <Text style={s.sectionLabel}>YOUR PLAN</Text>
          <View style={s.infoCard}>
            <InfoRow label="Goal"          value={GOAL_LABELS[profile.goal] ?? profile.goal} accent={c.primary} colors={c} />
            <InfoRow label="Weekly hours"  value={`${profile.weeklyHours}h`}                  accent={c.accent}  colors={c} />
            <InfoRow label="Training days" value={`${profile.daysAvailable.length} days`}      accent={c.success} colors={c} last />
          </View>
        </>
      )}

      {/* ── Training ── */}
      <Text style={s.sectionLabel}>TRAINING</Text>
      <View style={s.section}>
        <SettingRow
          icon="user"
          iconColor={c.primary}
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
            <View style={[s.iconBox, { backgroundColor: c.accent + '22' }]}>
              <Feather name="moon" size={15} color={c.accent} />
            </View>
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
            <View style={[s.iconBox, { backgroundColor: c.accent + '22' }]}>
              <Feather name="sliders" size={15} color={c.accent} />
            </View>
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
          iconColor={c.primary}
          label="Contact Support"
          sub="Get help with the app or your training"
          onPress={handleContactSupport}
          colors={c}
          showChevron
        />
        <SettingRow
          icon="shield"
          iconColor={c.success}
          label="Privacy Policy"
          sub="All data stays on your device"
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
          <View style={[s.iconBox, { backgroundColor: c.accent + '18' }]}>
            <Feather name="zap" size={15} color={c.accent} />
          </View>
          <View style={s.prefText}>
            <Text style={s.prefLabel}>DAG Coach</Text>
            <Text style={s.prefSub}>Version {APP_VERSION}</Text>
          </View>
        </View>
      </View>

      {/* ── Sign Out ── neutral, no red ── */}
      <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
        <Feather name="log-out" size={16} color={c.mutedForeground} />
        <Text style={s.logoutText}>Sign Out</Text>
      </TouchableOpacity>

      <View style={{ height: 20 }} />
    </ScrollView>
  );
}

// ── Sub-components ──────────────────────────────────────────────────────────

function SettingRow({ icon, iconColor, label, sub, onPress, colors: c, showChevron, last }: {
  icon: string;
  iconColor: string;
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
      <View style={{
        width: 32, height: 32, borderRadius: D.radius.sm,
        backgroundColor: iconColor + '22',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <Feather name={icon as any} size={16} color={iconColor} />
      </View>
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

function InfoRow({ label, value, accent, colors: c, last }: {
  label: string; value: string; accent: string; colors: ReturnType<typeof useColors>; last?: boolean;
}) {
  return (
    <View style={{
      flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
      paddingVertical: 13, paddingHorizontal: 16,
      borderBottomWidth: last ? 0 : 1, borderBottomColor: c.border,
    }}>
      <Text style={{ fontSize: 14, color: c.mutedForeground, fontFamily: 'Inter_400Regular' }}>
        {label}
      </Text>
      <Text style={{ fontSize: 14, color: accent, fontFamily: 'Inter_600SemiBold', fontWeight: '600' as const }}>
        {value}
      </Text>
    </View>
  );
}

// ── Styles ──────────────────────────────────────────────────────────────────

function makeStyles(c: ReturnType<typeof useColors>, insets: any) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: c.background },
    content: {
      paddingHorizontal: 20,
      paddingTop: Platform.OS === 'web' ? 80 : insets.top + 20,
      paddingBottom: Platform.OS === 'web' ? 34 + 84 : insets.bottom + 100,
    },
    screenTitle: {
      fontSize: 28, fontWeight: '700' as const, color: c.foreground,
      fontFamily: 'Inter_700Bold', marginBottom: 24,
    },

    // ── Profile card — gradient ────────────────────────────────────────────
    profileCard: {
      flexDirection: 'row' as const, alignItems: 'center' as const,
      borderRadius: D.radius.xl, padding: D.cardPad,
      marginBottom: 14, borderWidth: 1, borderColor: c.primary + '35', gap: 14,
    },
    avatar: {
      width: 54, height: 54, borderRadius: 27,
      backgroundColor: c.primary, alignItems: 'center' as const, justifyContent: 'center' as const,
      borderWidth: 2, borderColor: c.primary + '60',
    },
    avatarText: {
      fontSize: 22, fontWeight: '700' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold',
    },
    profileInfo: { flex: 1 },
    profileName: {
      fontSize: 18, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold',
    },
    profileGoal: {
      fontSize: 13, color: c.accent, marginTop: 2,
      fontFamily: 'Inter_500Medium', fontWeight: '500' as const,
    },
    editBtn: {
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: c.primary + '20',
      alignItems: 'center' as const, justifyContent: 'center' as const,
      borderWidth: 1, borderColor: c.primary + '40',
    },

    // ── Stats strip ───────────────────────────────────────────────────────
    statsRow: {
      flexDirection: 'row' as const, backgroundColor: c.card, borderRadius: D.radius.lg,
      marginBottom: D.sectionGap, borderWidth: 1, borderColor: c.border,
      paddingVertical: D.statRowPad,
    },
    statBox:    { flex: 1, alignItems: 'center' as const },
    statValue:  { fontSize: 22, fontWeight: '700' as const, fontFamily: 'Inter_700Bold' },
    statLabel:  { fontSize: 11, color: c.mutedForeground, marginTop: 3, fontFamily: 'Inter_500Medium' },
    statDivider:{ width: 1, backgroundColor: c.border },

    // ── Section labels ────────────────────────────────────────────────────
    sectionLabel: {
      ...D.sectionLabel,
      color: c.primary,
    },
    section: {
      backgroundColor: c.card, borderRadius: D.radius.lg,
      borderWidth: 1, borderColor: c.border, overflow: 'hidden' as const, marginBottom: 24,
    },
    infoCard: {
      backgroundColor: c.card, borderRadius: D.radius.lg,
      borderWidth: 1, borderColor: c.border, overflow: 'hidden' as const, marginBottom: 24,
    },

    // ── Preferences ───────────────────────────────────────────────────────
    preferenceRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    prefLast: { borderBottomWidth: 0 },
    prefLeft: {
      flexDirection: 'row' as const, alignItems: 'center' as const, gap: 14, flex: 1,
    },
    prefText: { flex: 1 },
    prefLabel: {
      fontSize: 15, color: c.foreground, fontFamily: 'Inter_500Medium', fontWeight: '500' as const,
    },
    prefSub: {
      fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_400Regular', marginTop: 1,
    },
    iconBox: {
      width: 32, height: 32, borderRadius: D.radius.sm,
      alignItems: 'center' as const, justifyContent: 'center' as const,
    },

    // ── Units toggle ──────────────────────────────────────────────────────
    unitToggle: {
      flexDirection: 'row' as const, borderRadius: D.radius.sm,
      overflow: 'hidden' as const, borderWidth: 1, borderColor: c.border,
    },
    unitBtn:           { paddingHorizontal: 10, paddingVertical: 7, backgroundColor: c.secondary },
    unitBtnActive:     { backgroundColor: c.primary },
    unitBtnText:       { fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_500Medium' },
    unitBtnTextActive: { color: '#FFFFFF', fontWeight: '600' as const },

    // ── Version row ───────────────────────────────────────────────────────
    versionRow: {
      flexDirection: 'row' as const, alignItems: 'center' as const,
      paddingVertical: 14, paddingHorizontal: 16, gap: 14,
    },

    // ── Sign out — neutral, no red ─────────────────────────────────────────
    logoutBtn: {
      flexDirection: 'row' as const, alignItems: 'center' as const,
      justifyContent: 'center' as const, gap: 8,
      paddingVertical: 16, borderRadius: D.radius.lg,
      borderWidth: 1, borderColor: c.border,
      backgroundColor: c.secondary, marginTop: 8,
    },
    logoutText: {
      fontSize: 15, color: c.mutedForeground,
      fontFamily: 'Inter_500Medium', fontWeight: '500' as const,
    },
  });
}
