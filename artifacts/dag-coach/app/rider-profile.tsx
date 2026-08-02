import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Switch, Alert, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useApp, RiderProfile } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const EXPERIENCE_OPTIONS = ['Beginner', 'Intermediate', 'Advanced', 'Elite'];
const GOAL_OPTIONS = [
  'Build fitness', 'Lose weight', 'Complete a sportive',
  'Race competitively', 'Improve FTP', 'General health',
];
const SEX_OPTIONS = ['Male', 'Female', 'Other'];

export default function RiderProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, saveProfile } = useApp();

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState('');
  const [weight, setWeight] = useState('');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');
  const [ftp, setFtp] = useState('');
  const [experience, setExperience] = useState('');
  const [goal, setGoal] = useState('');
  const [targetEvent, setTargetEvent] = useState('');
  const [weeklyHours, setWeeklyHours] = useState('');
  const [daysAvailable, setDaysAvailable] = useState<string[]>([]);
  const [indoorOnly, setIndoorOnly] = useState(false);
  const [zwiftUser, setZwiftUser] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setAge(profile.age);
      setSex(profile.sex);
      setWeight(profile.weight);
      setWeightUnit(profile.weightUnit);
      setFtp(profile.ftp);
      setExperience(profile.experience);
      setGoal(profile.goal);
      setTargetEvent(profile.targetEvent);
      setWeeklyHours(profile.weeklyHours);
      setDaysAvailable(profile.daysAvailable);
      setIndoorOnly(profile.indoorOnly);
      setZwiftUser(profile.zwiftUser);
    }
  }, []);

  function toggleDay(day: string) {
    setDaysAvailable(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
    Haptics.selectionAsync();
  }

  function selectOption(setter: (v: string) => void, value: string) {
    setter(value);
    Haptics.selectionAsync();
  }

  async function handleSave() {
    if (!name.trim()) { Alert.alert('Name required', 'Please enter your name.'); return; }
    if (!ftp.trim() || isNaN(parseInt(ftp))) { Alert.alert('FTP required', 'Please enter your FTP in watts.'); return; }
    if (daysAvailable.length === 0) { Alert.alert('Days required', 'Please select at least one training day.'); return; }
    if (!weeklyHours.trim()) { Alert.alert('Weekly hours required', 'Please enter your available training hours per week.'); return; }

    setSaving(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const p: RiderProfile = {
      id: profile?.id ?? `${Date.now()}`,
      name: name.trim(),
      age: age.trim(),
      sex,
      weight: weight.trim(),
      weightUnit,
      ftp: ftp.trim(),
      experience,
      goal,
      targetEvent: targetEvent.trim(),
      weeklyHours: weeklyHours.trim(),
      daysAvailable,
      indoorOnly,
      zwiftUser,
    };

    await saveProfile(p);
    setSaving(false);
    router.replace('/(tabs)');
  }

  const s = makeStyles(colors, insets);
  const isEditing = !!profile;

  return (
    <ScrollView style={s.root} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Text style={s.title}>{isEditing ? 'Edit Profile' : 'Rider Profile'}</Text>
      <Text style={s.subtitle}>
        {isEditing ? 'Update your details to refresh your training plan.' : 'Tell your coach about yourself to get a personalised training plan.'}
      </Text>

      {/* Name */}
      <Section title="About You" colors={colors}>
        <Field label="Name" colors={colors}>
          <TextInput style={s.input} placeholder="Your name" placeholderTextColor={colors.mutedForeground}
            value={name} onChangeText={setName} returnKeyType="next" />
        </Field>
        <Field label="Age" colors={colors}>
          <TextInput style={s.input} placeholder="e.g. 38" placeholderTextColor={colors.mutedForeground}
            value={age} onChangeText={setAge} keyboardType="number-pad" returnKeyType="next" />
        </Field>
        <Field label="Sex" colors={colors}>
          <View style={s.chips}>
            {SEX_OPTIONS.map(opt => (
              <Chip key={opt} label={opt} selected={sex === opt} onPress={() => selectOption(setSex, opt)} colors={colors} />
            ))}
          </View>
        </Field>
        <Field label={`Weight (${weightUnit})`} colors={colors}>
          <View style={s.row}>
            <TextInput style={[s.input, { flex: 1 }]} placeholder="e.g. 72" placeholderTextColor={colors.mutedForeground}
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
        </Field>
      </Section>

      {/* Cycling */}
      <Section title="Cycling Details" colors={colors}>
        <Field label="FTP (watts)" colors={colors}>
          <TextInput style={s.input} placeholder="e.g. 220" placeholderTextColor={colors.mutedForeground}
            value={ftp} onChangeText={setFtp} keyboardType="number-pad" returnKeyType="next" />
          <Text style={s.hint}>Functional Threshold Power. If unsure, leave at 200 and update after a test.</Text>
        </Field>
        <Field label="Cycling Experience" colors={colors}>
          <View style={s.chips}>
            {EXPERIENCE_OPTIONS.map(opt => (
              <Chip key={opt} label={opt} selected={experience === opt} onPress={() => selectOption(setExperience, opt)} colors={colors} />
            ))}
          </View>
        </Field>
      </Section>

      {/* Goals */}
      <Section title="Goals" colors={colors}>
        <Field label="Main Goal" colors={colors}>
          <View style={s.chips}>
            {GOAL_OPTIONS.map(opt => (
              <Chip key={opt} label={opt} selected={goal === opt} onPress={() => selectOption(setGoal, opt)} colors={colors} />
            ))}
          </View>
        </Field>
        <Field label="Target Event (optional)" colors={colors}>
          <TextInput style={s.input} placeholder="e.g. Gran Fondo Alps, local crit series"
            placeholderTextColor={colors.mutedForeground}
            value={targetEvent} onChangeText={setTargetEvent} returnKeyType="next" />
        </Field>
      </Section>

      {/* Schedule */}
      <Section title="Training Schedule" colors={colors}>
        <Field label="Weekly Training Hours" colors={colors}>
          <TextInput style={s.input} placeholder="e.g. 6" placeholderTextColor={colors.mutedForeground}
            value={weeklyHours} onChangeText={setWeeklyHours} keyboardType="decimal-pad" returnKeyType="done" />
        </Field>
        <Field label="Days Available to Train" colors={colors}>
          <View style={s.chips}>
            {DAYS.map(day => (
              <Chip key={day} label={day.slice(0, 3)} selected={daysAvailable.includes(day)}
                onPress={() => toggleDay(day)} colors={colors} />
            ))}
          </View>
        </Field>
        <View style={s.toggle}>
          <View style={s.toggleLeft}>
            <Text style={s.toggleLabel}>Indoor riding only</Text>
            <Text style={s.toggleSub}>All workouts on turbo trainer</Text>
          </View>
          <Switch value={indoorOnly} onValueChange={v => { setIndoorOnly(v); Haptics.selectionAsync(); }}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor="#FFFFFF" />
        </View>
        <View style={s.toggle}>
          <View style={s.toggleLeft}>
            <Text style={s.toggleLabel}>Zwift user</Text>
            <Text style={s.toggleSub}>Workouts optimised for Zwift</Text>
          </View>
          <Switch value={zwiftUser} onValueChange={v => { setZwiftUser(v); Haptics.selectionAsync(); }}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor="#FFFFFF" />
        </View>
      </Section>

      <TouchableOpacity style={[s.saveBtn, saving && s.saveBtnDisabled]} onPress={handleSave} disabled={saving} activeOpacity={0.8}>
        <Text style={s.saveBtnText}>{saving ? 'Generating your plan…' : isEditing ? 'Save & Refresh Plan' : 'Start Training'}</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

function Section({ title, children, colors }: { title: string; children: React.ReactNode; colors: any }) {
  return (
    <View style={{ marginBottom: 28 }}>
      <Text style={{
        fontSize: 13, fontWeight: '600' as const, color: colors.mutedForeground,
        letterSpacing: 1, textTransform: 'uppercase' as const, marginBottom: 12,
        fontFamily: 'Inter_600SemiBold',
      }}>{title}</Text>
      <View style={{
        backgroundColor: colors.card, borderRadius: 12, borderWidth: 1,
        borderColor: colors.border, overflow: 'hidden' as const,
      }}>
        {children}
      </View>
    </View>
  );
}

function Field({ label, children, colors }: { label: string; children: React.ReactNode; colors: any }) {
  return (
    <View style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <Text style={{ fontSize: 12, color: colors.mutedForeground, marginBottom: 8, fontFamily: 'Inter_500Medium', fontWeight: '500' as const }}>{label}</Text>
      {children}
    </View>
  );
}

function Chip({ label, selected, onPress, colors }: { label: string; selected: boolean; onPress: () => void; colors: any }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={{
        paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
        backgroundColor: selected ? colors.primary : colors.secondary,
        borderWidth: 1, borderColor: selected ? colors.primary : colors.border,
        marginRight: 8, marginBottom: 8,
      }}
    >
      <Text style={{
        fontSize: 13, fontWeight: selected ? '600' as const : '400' as const,
        color: selected ? colors.primaryForeground : colors.mutedForeground,
        fontFamily: selected ? 'Inter_600SemiBold' : 'Inter_400Regular',
      }}>{label}</Text>
    </TouchableOpacity>
  );
}

function makeStyles(colors: any, insets: any) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    content: {
      paddingHorizontal: 20,
      paddingTop: Platform.OS === 'web' ? 80 : insets.top + 20,
      paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 20,
    },
    title: {
      fontSize: 28, fontWeight: '700' as const, color: colors.foreground,
      fontFamily: 'Inter_700Bold', marginBottom: 6,
    },
    subtitle: {
      fontSize: 14, color: colors.mutedForeground, fontFamily: 'Inter_400Regular',
      marginBottom: 28, lineHeight: 20,
    },
    input: {
      color: colors.foreground, fontSize: 15, fontFamily: 'Inter_400Regular',
      paddingVertical: 4,
    },
    hint: {
      fontSize: 12, color: colors.mutedForeground, marginTop: 6,
      fontFamily: 'Inter_400Regular', lineHeight: 16,
    },
    chips: { flexDirection: 'row', flexWrap: 'wrap' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    unitToggle: {
      flexDirection: 'row', borderRadius: 8, overflow: 'hidden',
      borderWidth: 1, borderColor: colors.border,
    },
    unitBtn: {
      paddingHorizontal: 14, paddingVertical: 8,
      backgroundColor: colors.secondary,
    },
    unitBtnActive: { backgroundColor: colors.primary },
    unitBtnText: { fontSize: 13, color: colors.mutedForeground, fontFamily: 'Inter_500Medium' },
    unitBtnTextActive: { color: colors.primaryForeground, fontWeight: '600' as const },
    toggle: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      padding: 14, borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    toggleLeft: { flex: 1 },
    toggleLabel: { fontSize: 15, color: colors.foreground, fontFamily: 'Inter_500Medium' },
    toggleSub: { fontSize: 12, color: colors.mutedForeground, fontFamily: 'Inter_400Regular', marginTop: 2 },
    saveBtn: {
      backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 16,
      alignItems: 'center', marginTop: 8,
    },
    saveBtnDisabled: { opacity: 0.6 },
    saveBtnText: {
      color: colors.primaryForeground, fontSize: 16, fontWeight: '600' as const,
      fontFamily: 'Inter_600SemiBold',
    },
  });
}
