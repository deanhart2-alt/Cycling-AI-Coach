import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';
import { D } from '@/constants/design';

const FEELINGS = [
  { key: 'fresh', label: 'Fresh', icon: 'zap', description: 'Legs felt great, could have done more' },
  { key: 'good', label: 'Good', icon: 'thumbs-up', description: 'Solid session, felt on target' },
  { key: 'ok', label: 'OK', icon: 'minus', description: 'Showed up and put the work in' },
  { key: 'tired', label: 'Tired', icon: 'battery', description: 'Got it done, legs were heavy' },
  { key: 'not_feeling_myself', label: 'Not feeling myself', icon: 'alert-circle', description: 'Something felt off today' },
] as const;

type FeelingKey = typeof FEELINGS[number]['key'];

export default function CompleteRideScreen() {
  const c = useColors();
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date: string }>();
  const { getWorkoutForDate, completeRide, isRideCompleted } = useApp();

  const dateStr = date ?? new Date().toISOString().split('T')[0];
  const workout = getWorkoutForDate(dateStr);

  const [feeling, setFeeling] = useState<FeelingKey | ''>('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const alreadyDone = workout ? isRideCompleted(workout.id) : false;

  const s = makeStyles(c);

  if (!workout) {
    return (
      <View style={s.empty}>
        <Feather name="calendar" size={40} color={c.mutedForeground} />
        <Text style={s.emptyTitle}>No workout found</Text>
        <Text style={s.emptySub}>We couldn't find a workout for this day. Head back and try again.</Text>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Text style={s.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (alreadyDone) {
    return (
      <View style={s.empty}>
        <Feather name="check-circle" size={48} color={c.success} />
        <Text style={s.emptyTitle}>Ride already logged</Text>
        <Text style={s.emptySub}>You've already logged this one. Great work — enjoy the rest of your day.</Text>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <Text style={s.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  async function handleSubmit() {
    if (!feeling) {
      Alert.alert('How do you feel?', 'Please select how you felt after the ride.');
      return;
    }
    setSaving(true);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await completeRide(workout!.id, feeling, notes.trim());
    setSaving(false);
    router.replace('/(tabs)');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <ScrollView style={s.root} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      {/* Ride summary */}
      <View style={s.rideSummary}>
        <Feather name="check-circle" size={20} color={c.primary} />
        <Text style={s.rideSummaryText}>{workout.title}</Text>
      </View>

      {/* How do you feel? */}
      <Text style={s.question}>How do you feel?</Text>
      <Text style={s.questionSub}>This helps me shape what comes next for you.</Text>

      <View style={s.feelingList}>
        {FEELINGS.map(f => {
          const selected = feeling === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              style={[s.feelingCard, selected && s.feelingCardSelected]}
              onPress={() => { setFeeling(f.key); Haptics.selectionAsync(); }}
              activeOpacity={0.75}
            >
              <View style={[s.feelingIconBox, selected && s.feelingIconBoxSelected]}>
                <Feather
                  name={f.icon as any}
                  size={18}
                  color={selected ? '#FFFFFF' : c.mutedForeground}
                />
              </View>
              <View style={s.feelingTextBox}>
                <Text style={[s.feelingLabel, selected && s.feelingLabelSelected]}>{f.label}</Text>
                <Text style={s.feelingDesc}>{f.description}</Text>
              </View>
              {selected && (
                <Feather name="check" size={16} color={c.primary} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Notes */}
      <Text style={s.question}>Anything your coach should know?</Text>
      <Text style={s.questionSub}>Optional — share any context about today's ride.</Text>

      <TextInput
        style={s.notesInput}
        placeholder="e.g. Legs felt heavy, kept the effort honest and stayed in zone…"
        placeholderTextColor={c.mutedForeground}
        value={notes}
        onChangeText={setNotes}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
        maxLength={500}
      />
      <Text style={s.charCount}>{notes.length}/500</Text>

      {/* Submit */}
      <TouchableOpacity
        style={[s.submitBtn, (!feeling || saving) && s.submitBtnDisabled]}
        onPress={handleSubmit}
        disabled={!feeling || saving}
        activeOpacity={0.85}
      >
        <Feather name="check" size={20} color="#FFFFFF" />
        <Text style={s.submitBtnText}>{saving ? 'Saving…' : 'Log Ride'}</Text>
      </TouchableOpacity>

      <View style={{ height: 32 }} />
    </ScrollView>
    </KeyboardAvoidingView>
  );
}

function makeStyles(c: any) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: c.background },
    content: {
      paddingHorizontal: D.cardPad,
      paddingTop: 28,
      paddingBottom: Platform.OS === 'web' ? 40 : 28,
    },
    empty: {
      flex: 1, backgroundColor: c.background,
      alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 12,
    },
    emptyTitle: { fontSize: 20, fontWeight: '600' as const, color: c.foreground, fontFamily: 'Inter_600SemiBold' },
    emptySub: { fontSize: 14, color: c.mutedForeground, textAlign: 'center' as const, fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine },
    backBtn: {
      marginTop: 8, backgroundColor: c.card, borderRadius: D.radius.sm, paddingVertical: 12,
      paddingHorizontal: 24, borderWidth: 1, borderColor: c.border,
    },
    backBtnText: { fontSize: 15, color: c.foreground, fontFamily: 'Inter_500Medium', fontWeight: '500' as const },
    rideSummary: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: c.primary + '18', borderRadius: D.radius.md, padding: 14, marginBottom: D.sectionGap,
    },
    rideSummaryText: { fontSize: 14, color: c.primary, fontFamily: 'Inter_500Medium', fontWeight: '500' as const, flex: 1 },
    question: { fontSize: 20, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold', marginBottom: 4 },
    questionSub: { fontSize: 13, color: c.mutedForeground, fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine, marginBottom: 16 },
    feelingList: { gap: 10, marginBottom: 32 },
    feelingCard: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: c.card, borderRadius: D.radius.md, padding: 16,
      borderWidth: 1, borderColor: c.border,
    },
    feelingCardSelected: { borderColor: c.primary, backgroundColor: c.primary + '0D' },
    feelingIconBox: {
      width: 40, height: 40, borderRadius: D.radius.md,
      backgroundColor: c.secondary, alignItems: 'center', justifyContent: 'center',
    },
    feelingIconBoxSelected: { backgroundColor: c.primary },
    feelingTextBox: { flex: 1 },
    feelingLabel: { fontSize: 15, fontWeight: '600' as const, color: c.foreground, fontFamily: 'Inter_600SemiBold' },
    feelingLabelSelected: { color: c.primary },
    feelingDesc: { fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_400Regular', marginTop: 2, lineHeight: D.bodyLine },
    notesInput: {
      backgroundColor: c.card, color: c.foreground, borderRadius: D.radius.md,
      padding: 16, fontSize: 15, borderWidth: 1, borderColor: c.border,
      fontFamily: 'Inter_400Regular', minHeight: 100,
    },
    charCount: { fontSize: 11, color: c.mutedForeground, textAlign: 'right' as const, marginTop: 6, marginBottom: 24, fontFamily: 'Inter_400Regular' },
    submitBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
      backgroundColor: c.primary, borderRadius: D.radius.xl, paddingVertical: 20,
    },
    submitBtnDisabled: { opacity: 0.5 },
    submitBtnText: { fontSize: 16, fontWeight: '600' as const, color: '#FFFFFF', fontFamily: 'Inter_600SemiBold' },
  });
}
