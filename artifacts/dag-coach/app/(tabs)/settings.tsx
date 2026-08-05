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
import { D, DAG } from '@/constants/design';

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
    const url = `mailto:${email}?subject=${encodeURIComponent('DAG Coach Support')}`;
    Linking.canOpenURL(url).then(can => {
      if (can) Linking.openURL(url);
      else Alert.alert('Contact Support', `Email us at:\n${email}`);
    });
  }

  function handlePrivacyPolicy() {
    Alert.alert('Privacy Policy',
      'DAG Coach is built with your privacy in mind.\n\n' +
      '• All your data stays entirely on your device.\n\n' +
      '• Nothing is sent to any external server.\n\n' +
      '• We do not collect analytics or personal information.\n\n' +
      '• Signing out permanently deletes all data from your device.',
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

      {/* ── Profile card — DAG gradient hero ── */}
      {profile && (
        <LinearGradient
          colors={DAG.gradient}
          start={DAG.start}
          end={DAG.end}
          style={s.profileCard}
        >
          <View style={s.avatar}>
            <Text style={s.avatarText}>{profile.name.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={s.profileInfo}>
            <Text style={s.profileName}>{profile.name}</Text>
            <Text style={s.profileGoal}>{GOAL_LABELS[profile.goal] ?? 'Cycling coach'}</Text>
          </View>
          <TouchableOpacity style={s.editBtn} onPress={() => router.push('/rider-profile')} hitSlop={8}>
            <Feather name="edit-2" size={15} color="#FFFFFF" />
          </TouchableOpacity>
        </LinearGradient>
      )}

      {/* ── Three individual stat tiles ── */}
      {profile && (
        <View style={s.statTiles}>
          {/* Base Power — pink */}
          <View style={[s.statTile, { backgroundColor: DAG.pink }]}>
            <Text style={s.statTileValue}>{profile.ftp}w</Text>
            <Text style={s.statTileLabel}>Base Power</Text>
          </View>
          {/* Rides Done — orange */}
          <View style={[s.statTile, { backgroundColor: DAG.orange }]}>
            <Text style={s.statTileValue}>{totalRides}</Text>
            <Text style={s.statTileLabel}>Rides Done</Text>
          </View>
          {/* Total Load — yellow */}
          <View style={[s.statTile, { backgroundColor: DAG.yellow }]}>
            <Text style={[s.statTileValue, { color: DAG.black }]}>{totalLoad}</Text>
            <Text style={[s.statTileLabel, { color: DAG.black + 'CC' }]}>Total Load</Text>
          </View>
        </View>
      )}

      {/* ── Your Plan — separate filled cards ── */}
      {profile && (
        <>
          <Text style={s.sectionLabel}>YOUR PLAN</Text>
          <View style={s.planCards}>
            <PlanCard label="Goal"          value={GOAL_LABELS[profile.goal] ?? profile.goal} accent={DAG.pink} />
            <PlanCard label="Weekly hours"  value={`${profile.weeklyHours}h`}                  accent={DAG.orange} />
            <PlanCard label="Training days" value={`${profile.daysAvailable.length} days`}      accent={DAG.yellow} dark />
          </View>
        </>
      )}

      {/* ── Training ── */}
      <Text style={s.sectionLabel}>TRAINING</Text>
      <View style={s.section}>
        <SettingRow
          icon="user" iconBg={DAG.pink}
          label="Update my profile"
          sub="Edit your goal, availability and power"
          onPress={() => router.push('/rider-profile')}
          colors={c} showChevron
        />
      </View>

      {/* ── Preferences ── */}
      <Text style={s.sectionLabel}>PREFERENCES</Text>
      <View style={s.section}>
        <View style={s.preferenceRow}>
          <View style={s.prefLeft}>
            <View style={[s.iconBox, { backgroundColor: DAG.orange + '30' }]}>
              <Feather name="moon" size={15} color={DAG.orange} />
            </View>
            <View style={s.prefText}>
              <Text style={s.prefLabel}>Dark mode</Text>
              <Text style={s.prefSub}>Easier on the eyes during early rides</Text>
            </View>
          </View>
          <Switch
            value={isDark}
            onValueChange={toggleDarkMode}
            trackColor={{ true: DAG.pink, false: '#333333' }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={[s.preferenceRow, s.prefLast]}>
          <View style={s.prefLeft}>
            <View style={[s.iconBox, { backgroundColor: DAG.orange + '30' }]}>
              <Feather name="sliders" size={15} color={DAG.orange} />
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
        <SettingRow icon="mail"   iconBg={DAG.pink}   label="Contact Support" sub="Get help with the app or your training" onPress={handleContactSupport} colors={c} showChevron />
        <SettingRow icon="shield" iconBg={DAG.orange}  label="Privacy Policy"  sub="All data stays on your device"         onPress={handlePrivacyPolicy}  colors={c} showChevron last />
      </View>

      {/* ── App ── */}
      <Text style={s.sectionLabel}>APP</Text>
      <View style={s.section}>
        <View style={s.versionRow}>
          <View style={[s.iconBox, { backgroundColor: DAG.yellow + '30' }]}>
            <Feather name="zap" size={15} color={DAG.yellow} />
          </View>
          <View style={s.prefText}>
            <Text style={s.prefLabel}>DAG Coach</Text>
            <Text style={s.prefSub}>Version {APP_VERSION}</Text>
          </View>
        </View>
      </View>

      {/* ── Sign Out — no red ── */}
      <TouchableOpacity style={s.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
        <Feather name="log-out" size={16} color={c.mutedForeground} />
        <Text style={s.logoutText}>Sign Out</Text>
      </TouchableOpacity>

      <View style={{ height: 20 }} />
    </ScrollView>
  );
}

// ── Sub-components ──────────────────────────────────────────────────────────

function PlanCard({ label, value, accent, dark }: {
  label: string; value: string; accent: string; dark?: boolean;
}) {
  const textColor = dark ? DAG.black : '#FFFFFF';
  const subColor  = dark ? DAG.black + 'BB' : 'rgba(255,255,255,0.75)';
  return (
    <View style={{ backgroundColor: accent + '25', borderRadius: D.radius.md, padding: 14, marginBottom: 8 }}>
      <Text style={{ fontSize: 11, fontWeight: '700' as const, color: accent, fontFamily: 'Inter_700Bold', letterSpacing: 1, marginBottom: 4 }}>
        {label.toUpperCase()}
      </Text>
      <Text style={{ fontSize: 17, fontWeight: '700' as const, color: accent, fontFamily: 'Inter_700Bold' }}>
        {value}
      </Text>
    </View>
  );
}

function SettingRow({ icon, iconBg, label, sub, onPress, colors: c, showChevron, last }: {
  icon: string; iconBg: string; label: string; sub?: string;
  onPress?: () => void; colors: any; showChevron?: boolean; last?: boolean;
}) {
  return (
    <TouchableOpacity
      style={{
        flexDirection: 'row', alignItems: 'center',
        paddingVertical: 14, paddingHorizontal: 16,
        borderBottomWidth: last ? 0 : 1, borderBottomColor: '#1E1E1E',
        gap: 14,
      }}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={{
        width: 32, height: 32, borderRadius: D.radius.sm,
        backgroundColor: iconBg + '30',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <Feather name={icon as any} size={16} color={iconBg} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, color: '#FFFFFF', fontFamily: 'Inter_500Medium', fontWeight: '500' as const }}>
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

// ── Styles ──────────────────────────────────────────────────────────────────

function makeStyles(c: any, insets: any) {
  return StyleSheet.create({
    root:    { flex: 1, backgroundColor: c.background },
    content: {
      paddingHorizontal: 20,
      paddingTop: Platform.OS === 'web' ? 80 : insets.top + 20,
      paddingBottom: Platform.OS === 'web' ? 34 + 84 : insets.bottom + 100,
    },
    screenTitle: {
      fontSize: 28, fontWeight: '700' as const, color: '#FFFFFF',
      fontFamily: 'Inter_700Bold', marginBottom: 24,
    },

    // ── Profile gradient card ──────────────────────────────────────────────
    profileCard: {
      flexDirection: 'row' as const, alignItems: 'center' as const,
      borderRadius: D.radius.xl, padding: D.cardPad,
      marginBottom: 16, gap: 14,
    },
    avatar: {
      width: 54, height: 54, borderRadius: 27,
      backgroundColor: 'rgba(0,0,0,0.25)',
      alignItems: 'center' as const, justifyContent: 'center' as const,
    },
    avatarText:   { fontSize: 22, fontWeight: '700' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold' },
    profileInfo:  { flex: 1 },
    profileName:  { fontSize: 18, fontWeight: '700' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold' },
    profileGoal:  { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2, fontFamily: 'Inter_500Medium' },
    editBtn: {
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: 'rgba(255,255,255,0.2)',
      alignItems: 'center' as const, justifyContent: 'center' as const,
    },

    // ── Three stat tiles ───────────────────────────────────────────────────
    statTiles: {
      flexDirection: 'row' as const, gap: 10,
      marginBottom: D.sectionGap,
    },
    statTile: {
      flex: 1, borderRadius: D.radius.lg,
      paddingVertical: 16, paddingHorizontal: 10,
      alignItems: 'center' as const,
    },
    statTileValue: { fontSize: 22, fontWeight: '700' as const, color: '#FFFFFF', fontFamily: 'Inter_700Bold' },
    statTileLabel: { fontSize: 10, color: 'rgba(255,255,255,0.8)', marginTop: 3, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.5, textAlign: 'center' as const },

    // ── Section label ─────────────────────────────────────────────────────
    sectionLabel: { ...D.sectionLabel, color: DAG.orange },

    // ── Plan cards ────────────────────────────────────────────────────────
    planCards: { marginBottom: 24 },

    // ── Filled section cards ──────────────────────────────────────────────
    section: {
      backgroundColor: '#111111', borderRadius: D.radius.lg,
      overflow: 'hidden' as const, marginBottom: 24,
    },

    // ── Preferences ───────────────────────────────────────────────────────
    preferenceRow: {
      flexDirection: 'row' as const, alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      paddingVertical: 14, paddingHorizontal: 16,
      borderBottomWidth: 1, borderBottomColor: '#1E1E1E',
    },
    prefLast:  { borderBottomWidth: 0 },
    prefLeft:  { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 14, flex: 1 },
    prefText:  { flex: 1 },
    prefLabel: { fontSize: 15, color: '#FFFFFF', fontFamily: 'Inter_500Medium', fontWeight: '500' as const },
    prefSub:   { fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_400Regular', marginTop: 1 },
    iconBox:   { width: 32, height: 32, borderRadius: D.radius.sm, alignItems: 'center' as const, justifyContent: 'center' as const },

    // ── Units toggle ──────────────────────────────────────────────────────
    unitToggle: {
      flexDirection: 'row' as const, borderRadius: D.radius.sm,
      overflow: 'hidden' as const, borderWidth: 1, borderColor: '#2A2A2A',
    },
    unitBtn:           { paddingHorizontal: 10, paddingVertical: 7, backgroundColor: '#1E1E1E' },
    unitBtnActive:     { backgroundColor: DAG.pink },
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
      backgroundColor: '#111111', marginTop: 8,
    },
    logoutText: {
      fontSize: 15, color: c.mutedForeground,
      fontFamily: 'Inter_500Medium', fontWeight: '500' as const,
    },
  });
}
