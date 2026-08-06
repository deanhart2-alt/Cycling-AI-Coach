import React, { useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp, RiderProfile } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';
import { sanitiseFTP, wattsForZone, ZONES } from '@/constants/ftpZones';
import { T } from '@/constants/theme';

// ── Constants ─────────────────────────────────────────────────────────────

const GOALS = [
  {
    key: 'fitness',
    emoji: '🚴',
    label: 'Get fit',
    sub: 'Build endurance and feel stronger on the bike',
  },
  {
    key: 'faster',
    emoji: '⚡',
    label: 'Get faster',
    sub: 'Raise your power and improve your speed',
  },
  {
    key: 'race',
    emoji: '🏆',
    label: 'Race',
    sub: 'Structured training for competitive cycling',
  },
  {
    key: 'sportive',
    emoji: '🏔️',
    label: 'Sportive / Gran Fondo',
    sub: 'Train for a long-distance event or charity ride',
  },
  {
    key: 'weightloss',
    emoji: '🔥',
    label: 'Lose weight',
    sub: 'Longer, lower-intensity fat-burning sessions',
  },
  {
    key: 'wellbeing',
    emoji: '🧘',
    label: 'Mental wellbeing',
    sub: 'Flexible, enjoyable riding with less pressure',
  },
  {
    key: 'return',
    emoji: '🌱',
    label: 'Return to riding',
    sub: 'Gentle comeback after a break — sustainable and enjoyable',
  },
] as const;

const DAYS = [
  { key: 'Monday',    short: 'Mon' },
  { key: 'Tuesday',   short: 'Tue' },
  { key: 'Wednesday', short: 'Wed' },
  { key: 'Thursday',  short: 'Thu' },
  { key: 'Friday',    short: 'Fri' },
  { key: 'Saturday',  short: 'Sat' },
  { key: 'Sunday',    short: 'Sun' },
];

const HOUR_PRESETS = ['2', '3', '5', '7', '10'];

/** Coggan-standard FTP preset values for the onboarding picker. */
const FTP_PRESETS = ['100', '125', '150', '175', '200', '225', '250', '275', '300', '325', '350'];

// ── Component ─────────────────────────────────────────────────────────────

export default function OnboardingScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { saveProfile } = useApp();

  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [days, setDays] = useState<string[]>([]);
  const [hours, setHours] = useState('');
  const [customHours, setCustomHours] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  // FTP step (step 5)
  const [ftp, setFtp] = useState('');
  const [ftpCustom, setFtpCustom] = useState('');
  const [showFtpCustom, setShowFtpCustom] = useState(false);
  const [saving, setSaving] = useState(false);

  const fadeAnim = useRef(new Animated.Value(1)).current;

  function goToStep(next: number) {
    Haptics.selectionAsync();
    Animated.timing(fadeAnim, { toValue: 0, duration: 120, useNativeDriver: true }).start(() => {
      setStep(next);
      Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    });
  }

  function toggleDay(d: string) {
    setDays(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]);
    Haptics.selectionAsync();
  }

  function selectHours(h: string) {
    setHours(h);
    setShowCustom(false);
    setCustomHours('');
    Haptics.selectionAsync();
  }

  function selectCustom() {
    setHours('');
    setShowCustom(true);
    Haptics.selectionAsync();
  }

  async function finish() {
    const finalHours = showCustom ? customHours.trim() : hours;
    if (!finalHours) return;

    // Resolve FTP from step 5 selection
    let rawFtpStr: string;
    if (ftp === 'dontknow') {
      rawFtpStr = '200';
    } else if (showFtpCustom) {
      rawFtpStr = ftpCustom.trim() || '200';
    } else {
      rawFtpStr = ftp || '200';
    }
    const resolvedFtp = String(sanitiseFTP(rawFtpStr));

    setSaving(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const profile: RiderProfile = {
      id: `${Date.now()}`,
      name: name.trim(),
      age: '',
      sex: '',
      weight: '',
      weightUnit: 'kg',
      ftp: resolvedFtp,
      trainingBackground: '',
      goal,
      targetEvent: '',
      weeklyHours: finalHours,
      daysAvailable: days,
      workPattern: '',
      familyResponsibilities: '',
      bestTimeOfDay: '',
      interruptionFrequency: '',
      indoorOnly: false,
      zwiftUser: false,
    };

    await saveProfile(profile);
    setSaving(false);
    // AuthGate detects profile !== null and navigates to /(tabs) automatically
  }

  const s = makeStyles(c, insets);

  // ── Progress dots (steps 1–5) ──────────────────────────────────────────
  function ProgressDots({ current }: { current: number }) {
    return (
      <View style={s.progressRow}>
        {[1, 2, 3, 4, 5].map(i => (
          <View
            key={i}
            style={[s.dot, i <= current ? s.dotActive : s.dotInactive]}
          />
        ))}
      </View>
    );
  }

  // ── Back button ────────────────────────────────────────────────────────
  function BackBtn() {
    return (
      <TouchableOpacity style={s.backBtn} onPress={() => goToStep(step - 1)} hitSlop={16}>
        <Feather name="arrow-left" size={22} color={c.foreground} />
      </TouchableOpacity>
    );
  }

  // ── Step renderers ─────────────────────────────────────────────────────

  function renderWelcome() {
    return (
      <View style={s.welcome}>
        <View style={s.logoBlock}>
          <Text style={s.logoMark}>DAG</Text>
          <Text style={s.logoSub}>COACH</Text>
          <View style={s.logoDivider} />
        </View>

        <View style={s.welcomeBody}>
          <Text style={s.welcomeHeading}>Training that fits{'\n'}around your life.</Text>
          <Text style={s.welcomeSub}>
            Your plan adapts to your schedule, energy, and goals — not the other way around.
          </Text>
        </View>

        <View style={s.welcomeFooter}>
          <TouchableOpacity style={s.primaryBtn} onPress={() => goToStep(1)} activeOpacity={0.85}>
            <Text style={s.primaryBtnText}>Get Started</Text>
          </TouchableOpacity>
          <Text style={s.welcomeDisclaimer}>
            Your data stays on your device. No account required to try.
          </Text>
        </View>
      </View>
    );
  }

  function renderName() {
    const canContinue = name.trim().length > 0;
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={s.stepOuter}>
          <View style={s.stepTopBar}>
            <BackBtn />
            <ProgressDots current={1} />
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={s.stepContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={s.stepHeading}>What should I{'\n'}call you?</Text>
            <Text style={s.stepSub}>I'll use your name throughout the app.</Text>

            <View style={s.inputCard}>
              <TextInput
                style={s.largeInput}
                placeholder="Your first name"
                placeholderTextColor={c.mutedForeground}
                value={name}
                onChangeText={setName}
                autoFocus
                returnKeyType="next"
                autoCapitalize="words"
              />
            </View>
          </ScrollView>

          <View style={s.stepFooter}>
            <TouchableOpacity
              style={[s.primaryBtn, !canContinue && s.btnDisabled]}
              onPress={() => canContinue && goToStep(2)}
              activeOpacity={canContinue ? 0.85 : 1}
            >
              <Text style={s.primaryBtnText}>Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    );
  }

  function renderGoal() {
    const canContinue = goal !== '';
    return (
      <View style={s.stepOuter}>
        <View style={s.stepTopBar}>
          <BackBtn />
          <ProgressDots current={2} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={s.stepContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={s.stepHeading}>What brings you{'\n'}to DAG Coach?</Text>
          <Text style={s.stepSub}>
            Your plan is built around this. You can change it any time.
          </Text>

          <View style={s.goalList}>
            {GOALS.map(g => (
              <TouchableOpacity
                key={g.key}
                style={[s.goalCard, goal === g.key && s.goalCardSelected]}
                onPress={() => { setGoal(g.key); Haptics.selectionAsync(); }}
                activeOpacity={0.75}
              >
                <Text style={s.goalEmoji}>{g.emoji}</Text>
                <View style={s.goalText}>
                  <Text style={[s.goalLabel, goal === g.key && s.goalLabelSelected]}>
                    {g.label}
                  </Text>
                  <Text style={s.goalSub}>{g.sub}</Text>
                </View>
                {goal === g.key && (
                  <View style={s.goalCheck}>
                    <Feather name="check" size={14} color="#FFFFFF" />
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <View style={s.stepFooter}>
          <TouchableOpacity
            style={[s.primaryBtn, !canContinue && s.btnDisabled]}
            onPress={() => canContinue && goToStep(3)}
            activeOpacity={canContinue ? 0.85 : 1}
          >
            <Text style={s.primaryBtnText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  function renderDays() {
    const canContinue = days.length > 0;
    return (
      <View style={s.stepOuter}>
        <View style={s.stepTopBar}>
          <BackBtn />
          <ProgressDots current={3} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={s.stepContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={s.stepHeading}>Which days can{'\n'}you usually ride?</Text>
          <Text style={s.stepSub}>
            Don't worry if life gets in the way — this gives your coach a starting structure.
          </Text>

          <View style={s.daysGrid}>
            {DAYS.map(d => (
              <TouchableOpacity
                key={d.key}
                style={[s.dayPill, days.includes(d.key) && s.dayPillSelected]}
                onPress={() => toggleDay(d.key)}
                activeOpacity={0.75}
              >
                <Text style={[s.dayPillText, days.includes(d.key) && s.dayPillTextSelected]}>
                  {d.short}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {days.length > 0 && (
            <Text style={s.daysNote}>
              {days.length === 1
                ? '1 day selected'
                : `${days.length} days selected`}
            </Text>
          )}
        </ScrollView>

        <View style={s.stepFooter}>
          <TouchableOpacity
            style={[s.primaryBtn, !canContinue && s.btnDisabled]}
            onPress={() => canContinue && goToStep(4)}
            activeOpacity={canContinue ? 0.85 : 1}
          >
            <Text style={s.primaryBtnText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  function renderHours() {
    const finalHours = showCustom ? customHours.trim() : hours;
    const canContinue = finalHours.length > 0;

    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={s.stepOuter}>
          <View style={s.stepTopBar}>
            <BackBtn />
            <ProgressDots current={4} />
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={s.stepContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={s.stepHeading}>How many hours{'\n'}a week?</Text>
            <Text style={s.stepSub}>
              Be realistic — shorter and consistent beats longer and sporadic.
            </Text>

            <View style={s.hoursGrid}>
              {HOUR_PRESETS.map(h => (
                <TouchableOpacity
                  key={h}
                  style={[s.hourPill, !showCustom && hours === h && s.hourPillSelected]}
                  onPress={() => selectHours(h)}
                  activeOpacity={0.75}
                >
                  <Text style={[s.hourPillText, !showCustom && hours === h && s.hourPillTextSelected]}>
                    {h}h
                  </Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={[s.hourPill, showCustom && s.hourPillSelected]}
                onPress={selectCustom}
                activeOpacity={0.75}
              >
                <Text style={[s.hourPillText, showCustom && s.hourPillTextSelected]}>
                  Other
                </Text>
              </TouchableOpacity>
            </View>

            {showCustom && (
              <View style={s.inputCard}>
                <TextInput
                  style={s.largeInput}
                  placeholder="e.g. 8"
                  placeholderTextColor={c.mutedForeground}
                  value={customHours}
                  onChangeText={setCustomHours}
                  keyboardType="decimal-pad"
                  autoFocus
                />
              </View>
            )}

          </ScrollView>

          <View style={s.stepFooter}>
            <TouchableOpacity
              style={[s.primaryBtn, !canContinue && s.btnDisabled]}
              onPress={() => canContinue && goToStep(5)}
              activeOpacity={canContinue ? 0.85 : 1}
            >
              <Text style={s.primaryBtnText}>Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // ── Step 5: FTP ────────────────────────────────────────────────────────
  function renderFtp() {
    const dontKnow = ftp === 'dontknow';
    const hasSelection =
      dontKnow ||
      (showFtpCustom && ftpCustom.trim().length > 0) ||
      (!showFtpCustom && ftp !== '' && ftp !== 'dontknow');
    const canFinishFtp = hasSelection && !saving;

    let previewFtp = 0;
    if (dontKnow) previewFtp = 200;
    else if (showFtpCustom && ftpCustom.trim()) previewFtp = sanitiseFTP(ftpCustom.trim());
    else if (ftp && !showFtpCustom && ftp !== 'dontknow') previewFtp = sanitiseFTP(ftp);

    const z2 = previewFtp > 0 ? wattsForZone(ZONES[1], previewFtp) : null;
    const z4 = previewFtp > 0 ? wattsForZone(ZONES[3], previewFtp) : null;

    function selectFtpPreset(val: string) {
      setFtp(val); setShowFtpCustom(false); setFtpCustom('');
      Haptics.selectionAsync();
    }
    function selectFtpCustom() {
      setFtp(''); setShowFtpCustom(true);
      Haptics.selectionAsync();
    }
    function selectDontKnow() {
      setFtp('dontknow'); setShowFtpCustom(false); setFtpCustom('');
      Haptics.selectionAsync();
    }

    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={s.stepOuter}>
          <View style={s.stepTopBar}>
            <BackBtn />
            <ProgressDots current={5} />
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={s.stepContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={s.stepHeading}>What's your FTP?</Text>
            <Text style={s.stepSub}>
              Your Functional Threshold Power — the max watts you can sustain for ~1 hour. Every interval in your plan is calibrated from this number.
            </Text>

            {/* "I don't know my FTP" option */}
            <TouchableOpacity
              style={[s.ftpDontKnowCard, dontKnow && s.ftpDontKnowCardSelected]}
              onPress={selectDontKnow}
              activeOpacity={0.8}
            >
              <Text style={[s.ftpDontKnowTitle, dontKnow && { color: c.primary }]}>
                I don't know my FTP
              </Text>
              <Text style={s.ftpDontKnowSub}>
                We'll start you at 200w — a solid default. You can run an FTP test and update it anytime from Settings.
              </Text>
            </TouchableOpacity>

            {/* Divider */}
            <View style={s.ftpOrDivider}>
              <View style={s.ftpOrLine} />
              <Text style={s.ftpOrText}>OR SELECT YOUR FTP</Text>
              <View style={s.ftpOrLine} />
            </View>

            {/* Preset chips — reuses hourPill styles */}
            <View style={s.hoursGrid}>
              {FTP_PRESETS.map(p => (
                <TouchableOpacity
                  key={p}
                  style={[s.hourPill, !showFtpCustom && !dontKnow && ftp === p && s.hourPillSelected]}
                  onPress={() => selectFtpPreset(p)}
                  activeOpacity={0.75}
                >
                  <Text style={[s.hourPillText, !showFtpCustom && !dontKnow && ftp === p && s.hourPillTextSelected]}>
                    {p}w
                  </Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={[s.hourPill, showFtpCustom && s.hourPillSelected]}
                onPress={selectFtpCustom}
                activeOpacity={0.75}
              >
                <Text style={[s.hourPillText, showFtpCustom && s.hourPillTextSelected]}>
                  Custom
                </Text>
              </TouchableOpacity>
            </View>

            {showFtpCustom && (
              <View style={s.inputCard}>
                <TextInput
                  style={s.largeInput}
                  placeholder="e.g. 240"
                  placeholderTextColor={c.mutedForeground}
                  value={ftpCustom}
                  onChangeText={setFtpCustom}
                  keyboardType="number-pad"
                  autoFocus
                />
                <Text style={[s.stepSub, { marginTop: 4, textAlign: 'center' }]}>watts</Text>
              </View>
            )}

            {/* Live zone preview */}
            {previewFtp > 0 && z2 && z4 && (
              <View style={s.ftpZonePreview}>
                <Text style={s.ftpZonePreviewTitle}>
                  YOUR ZONES AT {previewFtp}w FTP
                </Text>
                <View style={s.ftpZoneRow}>
                  <View style={[s.ftpZoneDot, { backgroundColor: T.colors.orange }]} />
                  <Text style={s.ftpZoneLabel}>Z2 Endurance</Text>
                  <Text style={s.ftpZoneWatts}>{z2.lo}–{z2.hi}w</Text>
                </View>
                <View style={s.ftpZoneRow}>
                  <View style={[s.ftpZoneDot, { backgroundColor: T.colors.pink }]} />
                  <Text style={s.ftpZoneLabel}>Z4 Threshold</Text>
                  <Text style={s.ftpZoneWatts}>{z4.lo}–{z4.hi}w</Text>
                </View>
              </View>
            )}
          </ScrollView>

          <View style={s.stepFooter}>
            <TouchableOpacity
              style={[s.primaryBtn, !canFinishFtp && s.btnDisabled]}
              onPress={() => canFinishFtp && finish()}
              activeOpacity={canFinishFtp ? 0.85 : 1}
            >
              <Text style={s.primaryBtnText}>
                {saving ? 'Building your plan…' : 'Build My Plan 🚀'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // ── Main render ────────────────────────────────────────────────────────
  return (
    <View style={[s.root]}>
      <Animated.View style={[{ flex: 1 }, { opacity: fadeAnim }]}>
        {step === 0 && renderWelcome()}
        {step === 1 && renderName()}
        {step === 2 && renderGoal()}
        {step === 3 && renderDays()}
        {step === 4 && renderHours()}
        {step === 5 && renderFtp()}
      </Animated.View>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────

function makeStyles(c: any, insets: any) {
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: c.background,
    },

    // ── Welcome ──────────────────────────────────────────────────────────
    welcome: {
      flex: 1,
      paddingHorizontal: 28,
      paddingTop: insets.top + 20,
      paddingBottom: Platform.OS === 'web' ? 40 : insets.bottom + 20,
      justifyContent: 'space-between',
    },
    logoBlock: {
      alignItems: 'center',
      paddingTop: 32,
    },
    logoMark: {
      fontSize: 56,
      fontWeight: '700' as const,
      color: c.primary,
      fontFamily: 'Inter_700Bold',
      letterSpacing: 8,
    },
    logoSub: {
      fontSize: 13,
      fontWeight: '600' as const,
      color: c.mutedForeground,
      letterSpacing: 6,
      fontFamily: 'Inter_600SemiBold',
      marginTop: -4,
    },
    logoDivider: {
      width: 40,
      height: 2,
      backgroundColor: c.primary,
      borderRadius: 1,
      marginTop: 20,
    },
    welcomeBody: {
      flex: 1,
      justifyContent: 'center',
      paddingVertical: 32,
    },
    welcomeHeading: {
      fontSize: 32,
      fontWeight: '700' as const,
      color: c.foreground,
      fontFamily: 'Inter_700Bold',
      lineHeight: 40,
      marginBottom: 16,
    },
    welcomeSub: {
      fontSize: 16,
      color: c.mutedForeground,
      fontFamily: 'Inter_400Regular',
      lineHeight: 24,
    },
    welcomeFooter: {
      gap: 14,
    },
    welcomeDisclaimer: {
      fontSize: 12,
      color: c.mutedForeground,
      fontFamily: 'Inter_400Regular',
      textAlign: 'center' as const,
    },

    // ── Shared step chrome ─────────────────────────────────────────────
    stepOuter: {
      flex: 1,
      paddingTop: insets.top + 8,
      paddingBottom: Platform.OS === 'web' ? 40 : insets.bottom + 16,
    },
    stepTopBar: {
      flexDirection: 'row' as const,
      alignItems: 'center',
      paddingHorizontal: 20,
      paddingVertical: 12,
      gap: 16,
    },
    backBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: c.secondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    progressRow: {
      flexDirection: 'row' as const,
      gap: 8,
      flex: 1,
    },
    dot: {
      height: 4,
      flex: 1,
      borderRadius: 2,
    },
    dotActive:   { backgroundColor: c.primary },
    dotInactive: { backgroundColor: c.border },

    stepContent: {
      paddingHorizontal: 24,
      paddingTop: 12,
      paddingBottom: 24,
    },
    stepHeading: {
      fontSize: 28,
      fontWeight: '700' as const,
      color: c.foreground,
      fontFamily: 'Inter_700Bold',
      lineHeight: 36,
      marginBottom: 10,
    },
    stepSub: {
      fontSize: 15,
      color: c.mutedForeground,
      fontFamily: 'Inter_400Regular',
      lineHeight: 22,
      marginBottom: 32,
    },
    stepFooter: {
      paddingHorizontal: 24,
      paddingTop: 12,
    },

    // ── Shared button ──────────────────────────────────────────────────
    primaryBtn: {
      backgroundColor: c.primary,
      borderRadius: T.radius.xl,
      height: 60,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      shadowColor: c.primary,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.35,
      shadowRadius: 16,
      elevation: 8,
    },
    primaryBtnText: {
      color: c.primaryForeground,
      fontSize: 16,
      fontWeight: '600' as const,
      fontFamily: 'Inter_600SemiBold',
      letterSpacing: 0.2,
    },
    btnDisabled: {
      opacity: 0.45,
    },

    // ── Name step ─────────────────────────────────────────────────────
    inputCard: {
      backgroundColor: c.card,
      borderRadius: T.radius.md,
      borderWidth: 1,
      borderColor: c.border,
      paddingHorizontal: T.space.md,
      paddingVertical: T.space.md,
    },
    largeInput: {
      fontSize: 20,
      color: c.foreground,
      fontFamily: 'Inter_400Regular',
    },

    // ── Goal step ─────────────────────────────────────────────────────
    goalList: {
      gap: 10,
    },
    goalCard: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      backgroundColor: c.card,
      borderRadius: T.radius.md,
      padding: T.space.md,
      gap: T.space.md,
      borderWidth: 1.5,
      borderColor: c.border,
    },
    goalCardSelected: {
      borderColor: c.primary,
      backgroundColor: c.primary + '12',
    },
    goalEmoji: {
      fontSize: 26,
      width: 36,
      textAlign: 'center' as const,
    },
    goalText: { flex: 1 },
    goalLabel: {
      fontSize: 16,
      fontWeight: '600' as const,
      color: c.foreground,
      fontFamily: 'Inter_600SemiBold',
    },
    goalLabelSelected: { color: c.primary },
    goalSub: {
      fontSize: 13,
      color: c.mutedForeground,
      fontFamily: 'Inter_400Regular',
      marginTop: 2,
      lineHeight: 18,
    },
    goalCheck: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: c.primary,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },

    // ── Days step ─────────────────────────────────────────────────────
    daysGrid: {
      flexDirection: 'row' as const,
      flexWrap: 'wrap' as const,
      gap: 10,
    },
    dayPill: {
      paddingHorizontal: 20,
      paddingVertical: 14,
      borderRadius: 12,
      backgroundColor: c.card,
      borderWidth: 1.5,
      borderColor: c.border,
      minWidth: 72,
      alignItems: 'center' as const,
    },
    dayPillSelected: {
      backgroundColor: c.primary + '15',
      borderColor: c.primary,
    },
    dayPillText: {
      fontSize: 14,
      fontWeight: '500' as const,
      color: c.mutedForeground,
      fontFamily: 'Inter_500Medium',
    },
    dayPillTextSelected: {
      color: c.primary,
      fontWeight: '600' as const,
      fontFamily: 'Inter_600SemiBold',
    },
    daysNote: {
      marginTop: 16,
      fontSize: 13,
      color: c.mutedForeground,
      fontFamily: 'Inter_400Regular',
    },

    // ── Hours step ────────────────────────────────────────────────────
    hoursGrid: {
      flexDirection: 'row' as const,
      flexWrap: 'wrap' as const,
      gap: 10,
      marginBottom: 20,
    },
    hourPill: {
      paddingHorizontal: 22,
      paddingVertical: 16,
      borderRadius: 12,
      backgroundColor: c.card,
      borderWidth: 1.5,
      borderColor: c.border,
      minWidth: 80,
      alignItems: 'center' as const,
    },
    hourPillSelected: {
      backgroundColor: c.primary + '15',
      borderColor: c.primary,
    },
    hourPillText: {
      fontSize: 16,
      fontWeight: '500' as const,
      color: c.mutedForeground,
      fontFamily: 'Inter_500Medium',
    },
    hourPillTextSelected: {
      color: c.primary,
      fontWeight: '700' as const,
      fontFamily: 'Inter_700Bold',
    },
    // ── FTP step ──────────────────────────────────────────────────────────
    ftpDontKnowCard: {
      borderRadius: T.radius.md,
      borderWidth: 1.5,
      borderColor: c.border,
      backgroundColor: c.card,
      padding: T.space.md,
      marginBottom: T.space.lg,
    },
    ftpDontKnowCardSelected: {
      borderColor: c.primary,
      backgroundColor: c.primary + '12',
    },
    ftpDontKnowTitle: {
      fontSize: 16,
      fontWeight: '600' as const,
      color: c.foreground,
      fontFamily: 'Inter_600SemiBold',
      marginBottom: 6,
    },
    ftpDontKnowSub: {
      fontSize: 13,
      color: c.mutedForeground,
      fontFamily: 'Inter_400Regular',
      lineHeight: 18,
    },
    ftpOrDivider: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 10,
      marginBottom: 20,
    },
    ftpOrLine: {
      flex: 1,
      height: 1,
      backgroundColor: c.border,
    },
    ftpOrText: {
      ...T.type.section,
    },
    ftpZonePreview: {
      marginTop: 20,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
      padding: 16,
      gap: 10,
    },
    ftpZonePreviewTitle: {
      ...T.type.section,
      marginBottom: T.space.xs,
    },
    ftpZoneRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: 10,
    },
    ftpZoneDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
    },
    ftpZoneLabel: {
      flex: 1,
      fontSize: 14,
      color: c.foreground,
      fontFamily: 'Inter_400Regular',
    },
    ftpZoneWatts: {
      fontSize: 14,
      fontWeight: '700' as const,
      color: c.foreground,
      fontFamily: 'Inter_700Bold',
    },
  });
}
