import React, { useMemo } from 'react';
import {
  View, Text, ScrollView, Switch, StyleSheet, TouchableOpacity,
  Alert, Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import {
  useFonts,
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
} from '@expo-google-fonts/inter';

import { useApp } from '@/context/AppContext';
import { useTheme } from '@/context/ThemeContext';
import { T } from '@/constants/theme';
import {
  ProfileCard, StatTile, SectionHeader, SettingRow, StandardCard, SecondaryButton,
} from '@/components/dag';

// ── Constants ─────────────────────────────────────────────────────────────────

// C-4: corrected key map — matches every key in AppContext GOAL_CONFIG exactly.
// Previously had 'weight' (wrong) and 'endurance' (wrong), missing 6 goals.
const GOAL_LABELS: Record<string, string> = {
  race:       'Race Preparation',
  fitness:    'General Fitness',
  weightloss: 'Weight Loss',
  faster:     'Get Faster',
  wellbeing:  'Mental Wellbeing',
  sportive:   'First Sportive',
  return:     'Return After Injury',
};

// Legal URLs — served from the API server.
// EXPO_PUBLIC_LEGAL_BASE_URL must be set to the deployment base URL
// (e.g. https://your-app.replit.app) before App Store submission.
// Falls back to the dev domain so links work during development.
const LEGAL_BASE  = (process.env.EXPO_PUBLIC_LEGAL_BASE_URL ?? '').replace(/\/$/, '');
const PRIVACY_URL = LEGAL_BASE ? `${LEGAL_BASE}/api/legal/privacy` : '';
const TERMS_URL   = LEGAL_BASE ? `${LEGAL_BASE}/api/legal/terms`   : '';

// ── Screen ────────────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
  });
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  // C-6: use AppContext.logout() and deleteAccount() exclusively — do not call
  // supabase.auth.signOut() directly from this screen.
  const { profile, workouts, completedRides, saveProfile, logout, deleteAccount } = useApp();
  const { isDark, setThemeMode } = useTheme();

  const totalRides = completedRides?.length ?? 0;
  const totalLoad  = useMemo(
    () => Math.round((completedRides ?? []).reduce((sum, r) => {
      const w = (workouts ?? []).find(x => x.id === r.workoutId);
      return sum + (w?.tss ?? 0);
    }, 0)),
    [completedRides, workouts],
  );

  // C-6: consolidated sign-out — routes through AppContext.logout() which uses
  // try/finally to clear local state even when the network call fails.
  function handleSignOut() {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: () => logout(),
        },
      ]
    );
  }

  // C-9: account deletion with confirmation — purges all local data, signs out.
  // Full server-side deletion (Supabase admin API) is a follow-up requiring a
  // backend endpoint with the service-role key.
  function handleDeleteAccount() {
    Alert.alert(
      'Delete Account',
      'This will permanently remove all your training data, ride history, and coach conversations from this device and sign you out.\n\nThis cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete My Account',
          style: 'destructive',
          onPress: () => deleteAccount(),
        },
      ]
    );
  }

  function toggleWeightUnit() {
    if (!profile) return;
    saveProfile({ ...profile, weightUnit: profile.weightUnit === 'kg' ? 'lbs' : 'kg' });
  }

  // Open legal documents in the system browser
  function openPrivacyPolicy() {
    if (!PRIVACY_URL) {
      Alert.alert('Not Available', 'Privacy Policy is not configured yet. Contact support@dagcoach.app for details.');
      return;
    }
    Linking.openURL(PRIVACY_URL).catch(() =>
      Alert.alert('Error', 'Unable to open Privacy Policy. Please visit your app deployment URL/api/legal/privacy in your browser.')
    );
  }

  function openTerms() {
    if (!TERMS_URL) {
      Alert.alert('Not Available', 'Terms of Use is not configured yet. Contact support@dagcoach.app for details.');
      return;
    }
    Linking.openURL(TERMS_URL).catch(() =>
      Alert.alert('Error', 'Unable to open Terms of Use. Please visit your app deployment URL/api/legal/terms in your browser.')
    );
  }

  if (!fontsLoaded || !profile) return null;

  return (
    <ScrollView
      style={[s.root, { backgroundColor: T.colors.background }]}
      contentContainerStyle={[
        s.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Profile card — the screen's ONE HeroCard ─────────────────── */}
      <ProfileCard
        name={profile.name}
        goal={GOAL_LABELS[profile.goal] ?? profile.goal}
        onEdit={() => router.push('/rider-profile')}
      />

      {/* ── Stat tiles ───────────────────────────────────────────────── */}
      <View style={s.statRow}>
        <StatTile value={`${profile.ftp}w`} label="Base Power" />
        <StatTile value={String(totalRides)}  label="Rides Done" style={s.statMid} />
        <StatTile value={String(totalLoad)}   label="Total Load" />
      </View>

      {/* ── Your Plan ────────────────────────────────────────────────── */}
      <SectionHeader label="YOUR PLAN" style={s.sectionGap} />
      <View style={s.planCards}>
        <PlanInfo label="Goal"           value={GOAL_LABELS[profile.goal] ?? profile.goal} />
        <PlanInfo label="Weekly hours"   value={`${profile.weeklyHours}h`} />
        <PlanInfo label="Training days"  value={`${profile.daysAvailable.length} days`} last />
      </View>

      {/* ── Training ─────────────────────────────────────────────────── */}
      <SectionHeader label="TRAINING" style={s.sectionGap} />
      <StandardCard style={s.section}>
        <SettingRow
          icon="user"
          label="Update my profile"
          sub="Edit your goal, availability and power"
          onPress={() => router.push('/rider-profile')}
          showChevron
          last
        />
      </StandardCard>

      {/* ── Preferences ──────────────────────────────────────────────── */}
      <SectionHeader label="PREFERENCES" style={s.sectionGap} />
      <StandardCard style={s.section}>
        <SettingRow
          icon="moon"
          label="Dark Mode"
          right={
            <Switch
              value={isDark}
              onValueChange={v => setThemeMode(v ? 'dark' : 'light')}
              trackColor={{ true: T.colors.pink, false: T.colors.surface }}
              thumbColor={T.colors.white}
            />
          }
        />
        <SettingRow
          icon="activity"
          label="Weight unit"
          right={
            <View style={s.unitToggle}>
              {(['kg', 'lbs'] as const).map(u => (
                <TouchableOpacity
                  key={u}
                  style={[s.unitBtn, profile.weightUnit === u && s.unitBtnActive]}
                  onPress={toggleWeightUnit}
                >
                  <Text style={[s.unitBtnText, profile.weightUnit === u && s.unitBtnTextActive]}>
                    {u}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          }
          last
        />
      </StandardCard>

      {/* ── About ────────────────────────────────────────────────────── */}
      <SectionHeader label="ABOUT" style={s.sectionGap} />
      <StandardCard style={s.section}>
        <SettingRow icon="info"       label="App version"    sub="DAG Coach 1.0" />
        {/* C-8: both rows now open real hosted documents via Linking */}
        <SettingRow icon="shield"     label="Privacy Policy" onPress={openPrivacyPolicy} showChevron />
        <SettingRow icon="file-text"  label="Terms of Use"   onPress={openTerms}          showChevron last />
      </StandardCard>

      {/* ── Account ──────────────────────────────────────────────────── */}
      <SectionHeader label="ACCOUNT" style={s.sectionGap} />
      <StandardCard style={s.section}>
        {/* C-9: delete account row — opens confirmation Alert before acting */}
        <SettingRow
          icon="trash-2"
          label="Delete account"
          sub="Permanently removes all data from this device"
          onPress={handleDeleteAccount}
          showChevron
          last
        />
      </StandardCard>

      {/* ── Sign Out ─────────────────────────────────────────────────── */}
      {/* C-6: routes through AppContext.logout() which uses try/finally */}
      <SecondaryButton
        label="Sign Out"
        icon="log-out"
        onPress={handleSignOut}
        style={s.signOut}
      />
    </ScrollView>
  );
}

// ── Plan info row (inline — not a reusable component) ─────────────────────────

function PlanInfo({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[s.planRow, !last && s.planDivider]}>
      <Text style={s.planLabel}>{label.toUpperCase()}</Text>
      <Text style={s.planValue}>{value}</Text>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root:    { flex: 1 },
  content: { paddingHorizontal: 20 },

  // Stats row
  statRow: {
    flexDirection: 'row',
    gap:           T.space.sm,
    marginBottom:  T.space.sm,
  },
  statMid: { marginHorizontal: 0 },

  // Section spacing — 8pt grid
  sectionGap: { marginTop: T.space.xl, marginBottom: T.space.sm },

  // Plan cards
  planCards: {
    backgroundColor: T.colors.surface,
    borderRadius:    T.radius.lg,
    paddingHorizontal: T.space.md,
    shadowColor:     T.shadow.card.shadowColor,
    shadowOffset:    T.shadow.card.shadowOffset,
    shadowOpacity:   T.shadow.card.shadowOpacity,
    shadowRadius:    T.shadow.card.shadowRadius,
    elevation:       T.shadow.card.elevation,
  },
  planRow: {
    paddingVertical: T.space.md,
  },
  planDivider: {
    borderBottomWidth:  StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  planLabel: {
    fontSize:      10,
    fontFamily:    'Inter_700Bold',
    fontWeight:    '700',
    letterSpacing: 1.2,
    color:         T.colors.textMuted,
    marginBottom:  4,
  },
  planValue: {
    ...T.type.body,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
  },

  // Section group
  section: { paddingVertical: 0, paddingHorizontal: T.space.md },

  // Unit toggle — pink for active (interactive selected state)
  unitToggle: {
    flexDirection:   'row',
    backgroundColor: T.colors.surfaceDark,
    borderRadius:    T.radius.sm,
    padding:         2,
    gap:             2,
  },
  unitBtn: {
    paddingHorizontal: T.space.sm,
    paddingVertical:   4,
    borderRadius:      T.radius.xs,
  },
  unitBtnActive: {
    backgroundColor: T.colors.pink,
  },
  unitBtnText: {
    fontSize:   12,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    color:      T.colors.textMuted,
  },
  unitBtnTextActive: { color: T.colors.white },

  // Sign out
  signOut: { marginTop: T.space.xl },
});
