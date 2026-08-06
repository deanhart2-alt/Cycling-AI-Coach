import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Switch, Alert, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp, RiderProfile } from '@/context/AppContext';
import { T } from '@/constants/theme';
import * as Haptics from 'expo-haptics';

// ── Option lists ───────────────────────────────────────────────────────────

const TRAINING_BACKGROUNDS = [
  { key: 'new', label: 'New to structured training', sub: 'Riding for enjoyment, no training plan before' },
  { key: 'recreational', label: 'Recreational rider', sub: 'Regular rides, but training loosely' },
  { key: 'experienced', label: 'Experienced cyclist', sub: "I've followed training plans before" },
  { key: 'returning', label: 'Returning after time away', sub: 'Had a break due to life, injury, or burnout' },
  { key: 'competitive', label: 'Competitive cyclist', sub: 'I race or target measurable performance goals' },
];

const GOAL_OPTIONS = [
  { key: 'wellbeing',  label: 'Ride for mental wellbeing',           sub: 'Enjoyable, flexible, stress-free riding' },
  { key: 'fitness',   label: 'General fitness',                      sub: 'Progressive endurance and tempo work' },
  { key: 'weightloss',label: 'Lose weight',                          sub: 'Longer, lower-intensity fat-burning sessions' },
  { key: 'faster',    label: 'Get faster',                           sub: 'Structured intervals and FTP progression' },
  { key: 'sportive',  label: 'Complete my first sportive',           sub: 'Build the endurance to finish and enjoy it' },
  { key: 'race',      label: 'Race preparation',                     sub: 'Periodised training for competitive performance' },
  { key: 'return',    label: 'Return after injury or time away',     sub: 'Conservative progression with frequent recovery' },
];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const WORK_PATTERNS = [
  '9–5 weekdays', 'Shifts / irregular hours', 'Part-time', 'Self-employed / flexible',
  'Work from home', 'Currently not working',
];

const FAMILY_OPTIONS = [
  'No dependants', 'Young children', 'School-age children', 'Caring for a family member', 'Other responsibilities',
];

const TIME_OF_DAY = ['Early morning (before 8am)', 'Morning', 'Lunchtime', 'Afternoon', 'Evening', 'Flexible / varies'];

const INTERRUPTION_FREQ = [
  'Rarely — I can usually stick to my plan',
  'Sometimes — maybe once or twice a week',
  'Often — life regularly gets in the way',
  'Very often — I need a flexible plan',
];

const WELLBEING_TODAY = [
  { key: 'good', label: 'Good', icon: '😊' },
  { key: 'flat', label: 'A bit flat', icon: '😐' },
  { key: 'stressed', label: 'Stressed', icon: '😤' },
  { key: 'low_motivation', label: 'Low motivation', icon: '😔' },
  { key: 'not_myself', label: 'Not feeling myself', icon: '🌧' },
];

const CYCLING_PURPOSE = [
  { key: 'performance', label: 'I use cycling mainly for performance' },
  { key: 'wellbeing', label: 'I use cycling mainly for wellbeing' },
  { key: 'both', label: 'Both equally' },
];

const CYCLE_SYMPTOMS = [
  'Low energy', 'Cramps', 'Disrupted sleep', 'Higher perceived effort',
  'Feeling stronger than usual', 'Mood changes', 'Bloating',
];

const SEX_OPTIONS = ['Female', 'Male', 'Non-binary', 'Prefer not to say'];

// ── Component ──────────────────────────────────────────────────────────────

export default function RiderProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, saveProfile } = useApp();

  // Core
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState('');
  const [weight, setWeight] = useState('');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');
  const [ftp, setFtp] = useState('200');
  const [trainingBackground, setTrainingBackground] = useState('');
  const [goal, setGoal] = useState('');
  const [targetEvent, setTargetEvent] = useState('');

  // Your life
  const [weeklyHours, setWeeklyHours] = useState('');
  const [daysAvailable, setDaysAvailable] = useState<string[]>([]);
  const [workPattern, setWorkPattern] = useState('');
  const [familyResponsibilities, setFamilyResponsibilities] = useState('');
  const [bestTimeOfDay, setBestTimeOfDay] = useState('');
  const [interruptionFrequency, setInterruptionFrequency] = useState('');

  // Preferences
  const [indoorOnly, setIndoorOnly] = useState(false);
  const [zwiftUser, setZwiftUser] = useState(false);

  // Wellbeing (optional)
  const [wellbeingToday, setWellbeingToday] = useState('');
  const [cyclingPurpose, setCyclingPurpose] = useState('');

  // Cycle support (optional)
  const [cycleAwareCoaching, setCycleAwareCoaching] = useState(false);
  const [cyclePhase, setCyclePhase] = useState('');
  const [cycleSymptoms, setCycleSymptoms] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setAge(profile.age);
      setSex(profile.sex);
      setWeight(profile.weight);
      setWeightUnit(profile.weightUnit);
      setFtp(profile.ftp);
      setTrainingBackground(profile.trainingBackground ?? '');
      setGoal(profile.goal);
      setTargetEvent(profile.targetEvent);
      setWeeklyHours(profile.weeklyHours);
      setDaysAvailable(profile.daysAvailable);
      setWorkPattern(profile.workPattern ?? '');
      setFamilyResponsibilities(profile.familyResponsibilities ?? '');
      setBestTimeOfDay(profile.bestTimeOfDay ?? '');
      setInterruptionFrequency(profile.interruptionFrequency ?? '');
      setIndoorOnly(profile.indoorOnly);
      setZwiftUser(profile.zwiftUser);
      setWellbeingToday(profile.wellbeingToday ?? '');
      setCyclingPurpose(profile.cyclingPurpose ?? '');
      setCycleAwareCoaching(profile.cycleAwareCoaching ?? false);
      setCyclePhase(profile.cyclePhase ?? '');
      setCycleSymptoms(profile.cycleSymptoms ?? []);
    }
  }, []);

  function toggleDay(day: string) {
    setDaysAvailable(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]);
    Haptics.selectionAsync();
  }

  function toggleSymptom(s: string) {
    setCycleSymptoms(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
    Haptics.selectionAsync();
  }

  function pick(setter: (v: string) => void, value: string) {
    setter(value);
    Haptics.selectionAsync();
  }

  async function handleSave() {
    if (!name.trim()) { Alert.alert('Name missing', 'Please tell us your name.'); return; }
    if (!trainingBackground) { Alert.alert('Background missing', 'Please choose the option that fits you best.'); return; }
    if (!goal) { Alert.alert('Goal missing', 'Please choose a goal so your coach can shape your plan.'); return; }
    if (daysAvailable.length === 0) { Alert.alert('Training days missing', 'Please select at least one day you can train.'); return; }
    if (!weeklyHours.trim()) { Alert.alert('Weekly hours missing', 'How many hours a week can you realistically train?'); return; }

    setSaving(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const p: RiderProfile = {
      id: profile?.id ?? `${Date.now()}`,
      name: name.trim(),
      age: age.trim(),
      sex,
      weight: weight.trim(),
      weightUnit,
      ftp: ftp.trim() || '200',
      trainingBackground,
      goal,
      targetEvent: targetEvent.trim(),
      weeklyHours: weeklyHours.trim(),
      daysAvailable,
      workPattern,
      familyResponsibilities,
      bestTimeOfDay,
      interruptionFrequency,
      indoorOnly,
      zwiftUser,
      wellbeingToday: wellbeingToday || undefined,
      cyclingPurpose: cyclingPurpose || undefined,
      cycleAwareCoaching,
      cyclePhase: cycleAwareCoaching ? cyclePhase : undefined,
      cycleSymptoms: cycleAwareCoaching ? cycleSymptoms : undefined,
    };

    await saveProfile(p);
    setSaving(false);
    if (isEditing) {
      router.back();   // editing from Settings → return there
    }
    // First-time save: do NOT navigate here. saveProfile() sets profile state,
    // which triggers AuthGate condition 3 → router.replace('/(tabs)') from there.
    // Competing navigation in the same tick was the source of the race condition
    // that required the now-removed !inTabs guard in AuthGate.
  }

  const s = makeStyles(colors, insets);
  const isEditing = !!profile;

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">

      {/* Header */}
      <Text style={s.pageTitle}>{isEditing ? 'Update your profile' : 'Tell your coach about yourself'}</Text>
      <Text style={s.pageSub}>
        {isEditing
          ? 'Make any changes below and your plan will update automatically.'
          : 'Takes a few minutes. Your answers shape a plan built around your real life — not a perfect version of it.'}
      </Text>

      {/* ── About you ── */}
      <SectionHeader title="About you" colors={colors} />
      <Card colors={colors}>
        <FieldRow label="Your name" colors={colors}>
          <TextInput style={s.input} placeholder="What should I call you?" placeholderTextColor={colors.mutedForeground}
            value={name} onChangeText={setName} returnKeyType="next" />
        </FieldRow>
        <FieldRow label="Age (optional)" colors={colors}>
          <TextInput style={s.input} placeholder="e.g. 38" placeholderTextColor={colors.mutedForeground}
            value={age} onChangeText={setAge} keyboardType="number-pad" returnKeyType="next" />
        </FieldRow>
        <FieldRow label="Sex (optional)" colors={colors} last>
          <ChipRow>
            {SEX_OPTIONS.map(opt => (
              <Chip key={opt} label={opt} selected={sex === opt} onPress={() => pick(setSex, opt)} colors={colors} />
            ))}
          </ChipRow>
        </FieldRow>
      </Card>

      {/* ── Training background ── */}
      <SectionHeader title="Your cycling background" colors={colors} />
      <View style={s.radioList}>
        {TRAINING_BACKGROUNDS.map(opt => (
          <TouchableOpacity
            key={opt.key}
            style={[s.radioCard, trainingBackground === opt.key && s.radioCardSelected]}
            onPress={() => { setTrainingBackground(opt.key); Haptics.selectionAsync(); }}
            activeOpacity={0.75}
          >
            <View style={[s.radioCircle, trainingBackground === opt.key && s.radioCircleSelected]}>
              {trainingBackground === opt.key && <View style={s.radioInner} />}
            </View>
            <View style={s.radioText}>
              <Text style={[s.radioLabel, trainingBackground === opt.key && s.radioLabelSelected]}>{opt.label}</Text>
              <Text style={s.radioSub}>{opt.sub}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Goal ── */}
      <SectionHeader title="What do you want from your training?" colors={colors} />
      <Card colors={colors}>
        <FieldRow label="Main goal" colors={colors} last>
          <ChipRow>
            {GOAL_OPTIONS.map(opt => (
              <Chip key={opt.key} label={opt.label} selected={goal === opt.key}
                onPress={() => pick(setGoal, opt.key)} colors={colors} />
            ))}
          </ChipRow>
        </FieldRow>
      </Card>
      <Card colors={colors}>
        <FieldRow label="Target event (optional)" colors={colors} last>
          <TextInput style={s.input} placeholder="e.g. Ride London, local crit series, Gran Fondo Alps"
            placeholderTextColor={colors.mutedForeground}
            value={targetEvent} onChangeText={setTargetEvent} returnKeyType="next" />
        </FieldRow>
      </Card>

      {/* ── FTP ── */}
      <SectionHeader title="Your power (optional)" colors={colors} />
      <Card colors={colors}>
        <FieldRow label="FTP — your one-hour power (watts)" colors={colors} last>
          <TextInput style={s.input} placeholder="e.g. 220 — leave at 200 if you're not sure"
            placeholderTextColor={colors.mutedForeground}
            value={ftp} onChangeText={setFtp} keyboardType="number-pad" returnKeyType="next" />
          <Text style={s.hint}>
            This is the power you can sustain for about an hour. If you don't know yours yet, 200w is a safe starting point — you can update it later.
          </Text>
        </FieldRow>
      </Card>

      {/* ── Your life ── */}
      <SectionHeader title="Your life" icon="heart" colors={colors}
        subtitle="Your plan should fit your life — not the other way around." />

      <Card colors={colors}>
        <FieldRow label="How many hours a week can you realistically train?" colors={colors}>
          <TextInput style={s.input} placeholder="e.g. 5 — be realistic, not aspirational"
            placeholderTextColor={colors.mutedForeground}
            value={weeklyHours} onChangeText={setWeeklyHours} keyboardType="decimal-pad" returnKeyType="next" />
          <Text style={s.hint}>Include travel time if you ride outdoors. Shorter and consistent beats longer and sporadic.</Text>
        </FieldRow>

        <FieldRow label="Which days can you usually train?" colors={colors}>
          <ChipRow>
            {DAYS.map(day => (
              <Chip key={day} label={day.slice(0, 3)} selected={daysAvailable.includes(day)}
                onPress={() => toggleDay(day)} colors={colors} />
            ))}
          </ChipRow>
        </FieldRow>

        <FieldRow label="Work pattern" colors={colors}>
          <ChipRow>
            {WORK_PATTERNS.map(opt => (
              <Chip key={opt} label={opt} selected={workPattern === opt}
                onPress={() => pick(setWorkPattern, opt)} colors={colors} />
            ))}
          </ChipRow>
        </FieldRow>

        <FieldRow label="Family or caring responsibilities" colors={colors}>
          <ChipRow>
            {FAMILY_OPTIONS.map(opt => (
              <Chip key={opt} label={opt} selected={familyResponsibilities === opt}
                onPress={() => pick(setFamilyResponsibilities, opt)} colors={colors} />
            ))}
          </ChipRow>
        </FieldRow>

        <FieldRow label="Best time of day to train" colors={colors}>
          <ChipRow>
            {TIME_OF_DAY.map(opt => (
              <Chip key={opt} label={opt} selected={bestTimeOfDay === opt}
                onPress={() => pick(setBestTimeOfDay, opt)} colors={colors} />
            ))}
          </ChipRow>
        </FieldRow>

        <FieldRow label="How often does life get in the way of training?" colors={colors} last>
          <View style={s.radioListInline}>
            {INTERRUPTION_FREQ.map(opt => (
              <TouchableOpacity key={opt} style={s.inlineRadio}
                onPress={() => { setInterruptionFrequency(opt); Haptics.selectionAsync(); }}
                activeOpacity={0.7}>
                <View style={[s.radioCircle, interruptionFrequency === opt && s.radioCircleSelected]}>
                  {interruptionFrequency === opt && <View style={s.radioInner} />}
                </View>
                <Text style={[s.inlineRadioText, interruptionFrequency === opt && { color: colors.foreground }]}>{opt}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </FieldRow>
      </Card>

      {/* ── Preferences ── */}
      <SectionHeader title="Riding preferences" colors={colors} />
      <Card colors={colors}>
        <ToggleRow label="Indoor riding only" sub="All workouts on turbo trainer or smart bike"
          value={indoorOnly} onChange={v => { setIndoorOnly(v); Haptics.selectionAsync(); }} colors={colors} />
        <ToggleRow label="Zwift user" sub="I'll be riding on Zwift" last
          value={zwiftUser} onChange={v => { setZwiftUser(v); Haptics.selectionAsync(); }} colors={colors} />
      </Card>

      {/* Weight (optional) */}
      <SectionHeader title="Weight (optional)" colors={colors} />
      <Card colors={colors}>
        <FieldRow label={`Weight (${weightUnit})`} colors={colors} last>
          <View style={s.row}>
            <TextInput style={[s.input, { flex: 1 }]} placeholder="e.g. 72"
              placeholderTextColor={colors.mutedForeground}
              value={weight} onChangeText={setWeight} keyboardType="decimal-pad" returnKeyType="next" />
            <View style={s.unitToggle}>
              {(['kg', 'lbs'] as const).map(u => (
                <TouchableOpacity key={u} style={[s.unitBtn, weightUnit === u && s.unitBtnActive]}
                  onPress={() => { setWeightUnit(u); Haptics.selectionAsync(); }}>
                  <Text style={[s.unitBtnText, weightUnit === u && s.unitBtnTextActive]}>{u}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </FieldRow>
      </Card>

      {/* ── Wellbeing (optional) ── */}
      <SectionHeader title="How you're feeling — optional" icon="sun" colors={colors}
        subtitle="This is private and helps your coach check in on more than just watts." />

      <Card colors={colors}>
        <FieldRow label="How are you feeling today?" colors={colors} last>
          <View style={s.radioListInline}>
            {WELLBEING_TODAY.map(opt => (
              <TouchableOpacity key={opt.key} style={s.inlineRadio}
                onPress={() => { setWellbeingToday(wellbeingToday === opt.key ? '' : opt.key); Haptics.selectionAsync(); }}
                activeOpacity={0.7}>
                <View style={[s.radioCircle, wellbeingToday === opt.key && s.radioCircleSelected]}>
                  {wellbeingToday === opt.key && <View style={s.radioInner} />}
                </View>
                <Text style={[s.inlineRadioText, wellbeingToday === opt.key && { color: colors.foreground }]}>
                  {opt.icon}  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[s.hint, { marginTop: 10 }]}>
            Your coach will never pressure you to train through a hard day. If you're struggling, say so — your plan will adapt.
          </Text>
        </FieldRow>
      </Card>

      <Card colors={colors}>
        <FieldRow label="What does cycling mean to you?" colors={colors} last>
          <View style={s.radioListInline}>
            {CYCLING_PURPOSE.map(opt => (
              <TouchableOpacity key={opt.key} style={s.inlineRadio}
                onPress={() => { setCyclingPurpose(cyclingPurpose === opt.key ? '' : opt.key); Haptics.selectionAsync(); }}
                activeOpacity={0.7}>
                <View style={[s.radioCircle, cyclingPurpose === opt.key && s.radioCircleSelected]}>
                  {cyclingPurpose === opt.key && <View style={s.radioInner} />}
                </View>
                <Text style={[s.inlineRadioText, cyclingPurpose === opt.key && { color: colors.foreground }]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </FieldRow>
      </Card>

      {/* ── Menstrual cycle support (optional) ── */}
      <SectionHeader title="Cycle-aware coaching — optional" icon="activity" colors={colors}
        subtitle="Your cycle affects energy, recovery, and effort. Sharing this helps your coach support you better. Everything here is private and non-diagnostic." />

      <Card colors={colors}>
        <ToggleRow label="Enable cycle-aware coaching" sub="I'd like my plan to adapt around my cycle"
          value={cycleAwareCoaching}
          onChange={v => { setCycleAwareCoaching(v); Haptics.selectionAsync(); }}
          colors={colors} last={!cycleAwareCoaching} />

        {cycleAwareCoaching && (
          <>
            <FieldRow label="Current cycle phase (optional)" colors={colors}>
              <ChipRow>
                {['Menstrual (period)', 'Follicular (pre-ovulation)', 'Ovulation', 'Luteal (pre-period)', 'Not sure'].map(opt => (
                  <Chip key={opt} label={opt} selected={cyclePhase === opt}
                    onPress={() => pick(setCyclePhase, opt)} colors={colors} />
                ))}
              </ChipRow>
            </FieldRow>

            <FieldRow label="Any symptoms today? (optional)" colors={colors} last>
              <ChipRow>
                {CYCLE_SYMPTOMS.map(s => (
                  <Chip key={s} label={s} selected={cycleSymptoms.includes(s)}
                    onPress={() => toggleSymptom(s)} colors={colors} />
                ))}
              </ChipRow>
              <Text style={[s.hint, { marginTop: 10 }]}>
                This information never leaves your device and is only used to adapt your training intensity.
              </Text>
            </FieldRow>
          </>
        )}
      </Card>

      {/* ── Save ── */}
      <TouchableOpacity
        style={[s.saveBtn, saving && s.saveBtnDisabled]}
        onPress={handleSave}
        disabled={saving}
        activeOpacity={0.85}
      >
        <Text style={s.saveBtnText}>
          {saving ? 'Building your plan…' : isEditing ? 'Save & refresh plan' : 'Build my plan'}
        </Text>
      </TouchableOpacity>

      <Text style={s.footer}>
        Your plan is generated entirely on your device. Nothing is sent to any server.
      </Text>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────

function SectionHeader({ title, subtitle, icon, colors }: {
  title: string; subtitle?: string; icon?: string; colors: any;
}) {
  return (
    <View style={{ marginTop: T.space.xl, marginBottom: T.space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: T.space.xs }}>
        {icon && <Feather name={icon as any} size={11} color={T.colors.orange} />}
        <Text style={T.type.section}>{title.toUpperCase()}</Text>
      </View>
      {subtitle && (
        <Text style={{
          ...T.type.caption,
          marginTop: T.space.xs,
          lineHeight: 18,
        }}>{subtitle}</Text>
      )}
    </View>
  );
}

function Card({ colors, children }: { colors: any; children: React.ReactNode }) {
  return (
    <View style={{
      backgroundColor: colors.card, borderRadius: T.radius.md,
      borderWidth: 1, borderColor: colors.border, overflow: 'hidden' as const,
    }}>
      {children}
    </View>
  );
}

function FieldRow({ label, children, colors, last }: {
  label: string; children: React.ReactNode; colors: any; last?: boolean;
}) {
  return (
    <View style={{
      padding: 18,
      borderBottomWidth: last ? 0 : 1,
      borderBottomColor: colors.border,
    }}>
      <Text style={{
        fontSize: 13, color: colors.mutedForeground, marginBottom: 10,
        fontFamily: 'Inter_500Medium', fontWeight: '500' as const,
      }}>{label}</Text>
      {children}
    </View>
  );
}

function ToggleRow({ label, sub, value, onChange, colors, last }: {
  label: string; sub: string; value: boolean; onChange: (v: boolean) => void; colors: any; last?: boolean;
}) {
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      padding: 14, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border,
    }}>
      <View style={{ flex: 1, marginRight: 12 }}>
        <Text style={{ fontSize: 14, color: colors.foreground, fontFamily: 'Inter_500Medium', fontWeight: '500' as const }}>{label}</Text>
        <Text style={{ fontSize: 12, color: colors.mutedForeground, marginTop: 2, fontFamily: 'Inter_400Regular' }}>{sub}</Text>
      </View>
      <Switch value={value} onValueChange={onChange}
        trackColor={{ true: colors.primary, false: colors.border }}
        thumbColor="#FFFFFF" />
    </View>
  );
}

function ChipRow({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{children}</View>;
}

function Chip({ label, selected, onPress, colors }: {
  label: string; selected: boolean; onPress: () => void; colors: any;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={{
        paddingHorizontal: T.space.md, paddingVertical: T.space.sm, borderRadius: T.radius.full,
        backgroundColor: selected ? colors.primary : colors.secondary,
        borderWidth: 1, borderColor: selected ? colors.primary : colors.border,
        marginRight: T.space.sm, marginBottom: T.space.sm,
      }}
    >
      <Text style={{
        fontSize: 13,
        fontWeight: selected ? '600' as const : '400' as const,
        color: selected ? colors.primaryForeground : colors.mutedForeground,
        fontFamily: selected ? 'Inter_600SemiBold' : 'Inter_400Regular',
      }}>{label}</Text>
    </TouchableOpacity>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────

function makeStyles(colors: any, insets: any) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    content: {
      paddingHorizontal: 20,
      paddingTop: 28,
      paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 20,
    },
    pageTitle: {
      ...T.type.hero,
      fontSize: 28,
      lineHeight: 34,
      marginBottom: T.space.sm,
    },
    pageSub: {
      fontSize: 14, color: colors.mutedForeground, fontFamily: 'Inter_400Regular',
      lineHeight: 20, marginBottom: 10,
    },
    input: {
      color: colors.foreground, fontSize: 15, fontFamily: 'Inter_400Regular', paddingVertical: 2,
    },
    hint: {
      fontSize: 12, color: colors.mutedForeground, fontFamily: 'Inter_400Regular',
      lineHeight: 17, marginTop: 6,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    unitToggle: {
      flexDirection: 'row', borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: colors.border,
    },
    unitBtn: { paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.secondary },
    unitBtnActive: { backgroundColor: colors.primary },
    unitBtnText: { fontSize: 13, color: colors.mutedForeground, fontFamily: 'Inter_500Medium' },
    unitBtnTextActive: { color: colors.primaryForeground, fontWeight: '600' as const },
    radioList: { gap: 12 },
    radioCard: {
      flexDirection: 'row', alignItems: 'flex-start', gap: T.space.md,
      backgroundColor: colors.card, borderRadius: T.radius.md, padding: 18,
      borderWidth: 1, borderColor: colors.border,
    },
    radioCardSelected: { borderColor: colors.primary, backgroundColor: colors.primary + '0D' },
    radioCircle: {
      width: 20, height: 20, borderRadius: 10, borderWidth: 2,
      borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginTop: 1,
    },
    radioCircleSelected: { borderColor: colors.primary },
    radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
    radioText: { flex: 1 },
    radioLabel: { fontSize: 15, color: colors.foreground, fontFamily: 'Inter_500Medium', fontWeight: '500' as const },
    radioLabelSelected: { color: colors.primary, fontFamily: 'Inter_600SemiBold', fontWeight: '600' as const },
    radioSub: { fontSize: 12, color: colors.mutedForeground, marginTop: 2, fontFamily: 'Inter_400Regular' },
    radioListInline: { gap: 10 },
    inlineRadio: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    inlineRadioText: { fontSize: 14, color: colors.mutedForeground, fontFamily: 'Inter_400Regular', flex: 1 },
    saveBtn: {
      backgroundColor: colors.primary,
      borderRadius: T.radius.xl,
      height: 60,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      marginTop: T.space.xl,
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.35,
      shadowRadius: 16,
      elevation: 8,
    },
    saveBtnDisabled: { opacity: 0.45 },
    saveBtnText: { color: colors.primaryForeground, fontSize: 16, fontWeight: '600' as const, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.2 },
    footer: {
      fontSize: 12, color: colors.mutedForeground, textAlign: 'center' as const,
      marginTop: 14, fontFamily: 'Inter_400Regular', lineHeight: 17,
    },
  });
}
