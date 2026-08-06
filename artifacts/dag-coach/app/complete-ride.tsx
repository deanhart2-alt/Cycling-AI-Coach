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
import { T } from '@/constants/theme';
import colors from '@/constants/colors';

// ── Structured feelings ───────────────────────────────────────────────────

const FEELINGS = [
  {
    key:         'excellent',
    label:       'Excellent',
    icon:        'zap',
    description: 'Felt strong from start to finish',
  },
  {
    key:         'good',
    label:       'Good',
    icon:        'thumbs-up',
    description: 'Solid session, felt on target',
  },
  {
    key:         'as_expected',
    label:       'As expected',
    icon:        'check-circle',
    description: 'Exactly what the session called for',
  },
  {
    key:         'hard',
    label:       'Hard',
    icon:        'activity',
    description: 'Pushed through but it was tough',
  },
  {
    key:         'exhausted',
    label:       'Exhausted',
    icon:        'battery',
    description: 'Dug very deep — need real recovery',
  },
  {
    key:         'pain',
    label:       'Pain or discomfort',
    icon:        'alert-triangle',
    description: 'Something didn\'t feel right physically',
  },
] as const;

type FeelingKey = typeof FEELINGS[number]['key'];

// ── RPE colours ───────────────────────────────────────────────────────────
// Intensity gradient sourced from colors.zones: yellow → orange → pink
function rpeColor(n: number, selected: boolean): string {
  if (!selected) return 'transparent';
  if (n <= 3) return colors.zones.tempo;      // yellow — easy / recovery
  if (n <= 7) return colors.zones.recovery;   // orange — moderate / threshold
  return colors.zones.endurance;              // pink   — hard / max effort
}

const RPE_ROWS = [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10]];

// ── Screen ────────────────────────────────────────────────────────────────

export default function CompleteRideScreen() {
  const c = useColors();
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date: string }>();
  const { getWorkoutForDate, completeRide, isRideCompleted } = useApp();

  const dateStr = date ?? new Date().toISOString().split('T')[0];
  const workout = getWorkoutForDate(dateStr);

  const [rpe, setRpe] = useState<number | null>(null);
  const [feeling, setFeeling] = useState<FeelingKey | ''>('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const alreadyDone = workout ? isRideCompleted(workout.id) : false;
  const s = makeStyles(c);

  // ── Edge-case screens ─────────────────────────────────────────────────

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

  // ── Submit ────────────────────────────────────────────────────────────

  async function handleSubmit() {
    if (!feeling) {
      Alert.alert('How do you feel?', 'Please select how you felt after the ride.');
      return;
    }
    if (rpe === null) {
      Alert.alert('Rate the effort', 'Please select an RPE from 1–10 before logging.');
      return;
    }
    setSaving(true);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // Legacy `feeling` param receives the structured key; rpe + structuredFeeling stored separately
    await completeRide(workout!.id, feeling, notes.trim(), rpe, feeling);
    setSaving(false);
    router.replace('/(tabs)');
  }

  // ── Render ────────────────────────────────────────────────────────────

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={s.root}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Ride summary */}
        <View style={s.rideSummary}>
          <Feather name="check-circle" size={20} color={c.primary} />
          <Text style={s.rideSummaryText}>{workout.title}</Text>
        </View>

        {/* ── RPE picker ───────────────────────────────────────────── */}
        <Text style={s.question}>How hard was it?</Text>
        <Text style={s.questionSub}>
          Rate the effort from 1 (very easy) to 10 (absolute maximum).
        </Text>

        <View style={s.rpeGrid}>
          {RPE_ROWS.map((row, ri) => (
            <View key={ri} style={s.rpeRow}>
              {row.map(n => {
                const selected = rpe === n;
                const bg = rpeColor(n, selected);
                return (
                  <TouchableOpacity
                    key={n}
                    style={[
                      s.rpeTile,
                      selected
                        ? { backgroundColor: bg, borderColor: bg }
                        : { borderColor: c.border },
                    ]}
                    onPress={() => { setRpe(n); Haptics.selectionAsync(); }}
                    activeOpacity={0.7}
                  >
                    <Text style={[s.rpeTileNum, selected && s.rpeTileNumSelected]}>
                      {n}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>

        {/* RPE scale legend */}
        <View style={s.rpeLegend}>
          <Text style={s.rpeLegendText}>1 = very easy</Text>
          <Text style={s.rpeLegendText}>10 = maximum</Text>
        </View>

        {/* ── Structured feeling ───────────────────────────────────── */}
        <Text style={s.question}>How do you feel?</Text>
        <Text style={s.questionSub}>This helps your coach shape what comes next.</Text>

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
                  <Text style={[s.feelingLabel, selected && s.feelingLabelSelected]}>
                    {f.label}
                  </Text>
                  <Text style={s.feelingDesc}>{f.description}</Text>
                </View>
                {selected && <Feather name="check" size={16} color={c.primary} />}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Pain safety card — shown inline when pain is selected */}
        {feeling === 'pain' && (
          <View style={s.painCard}>
            <Feather name="alert-triangle" size={16} color="#FF7A00" style={{ marginTop: 1 }} />
            <Text style={s.painCardText}>
              Stop intense training until you understand the cause. If symptoms persist
              or worsen, please consult a sports physiotherapist or your doctor — don't
              push through unexplained pain. Your coach will be informed when you chat.
            </Text>
          </View>
        )}

        {/* ── Notes ───────────────────────────────────────────────── */}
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

        {/* ── Submit ──────────────────────────────────────────────── */}
        <TouchableOpacity
          style={[s.submitBtn, (!feeling || rpe === null || saving) && s.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={!feeling || rpe === null || saving}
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

// ── Styles ────────────────────────────────────────────────────────────────

function makeStyles(c: any) {
  return StyleSheet.create({
    root:    { flex: 1, backgroundColor: c.background },
    content: {
      paddingHorizontal: D.cardPad,
      paddingTop: 28,
      paddingBottom: Platform.OS === 'web' ? 40 : 28,
    },

    // Edge-case screens
    empty: {
      flex: 1, backgroundColor: c.background,
      alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 12,
    },
    emptyTitle: {
      fontSize: 20, fontWeight: '600' as const,
      color: c.foreground, fontFamily: 'Inter_600SemiBold',
    },
    emptySub: {
      fontSize: 14, color: c.mutedForeground, textAlign: 'center' as const,
      fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine,
    },
    backBtn: {
      marginTop: 8, backgroundColor: c.card, borderRadius: D.radius.sm,
      paddingVertical: 12, paddingHorizontal: 24,
      borderWidth: 1, borderColor: c.border,
    },
    backBtnText: {
      fontSize: 15, color: c.foreground,
      fontFamily: 'Inter_500Medium', fontWeight: '500' as const,
    },

    // Ride summary bar
    rideSummary: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: c.primary + '18', borderRadius: D.radius.md,
      padding: 14, marginBottom: D.sectionGap,
    },
    rideSummaryText: {
      fontSize: 14, color: c.primary,
      fontFamily: 'Inter_500Medium', fontWeight: '500' as const, flex: 1,
    },

    // Section headings
    question: {
      fontSize: 20, fontWeight: '700' as const,
      color: c.foreground, fontFamily: 'Inter_700Bold', marginBottom: 4,
    },
    questionSub: {
      fontSize: 13, color: c.mutedForeground,
      fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine, marginBottom: 16,
    },

    // RPE picker
    rpeGrid:  { gap: 8, marginBottom: 8 },
    rpeRow:   { flexDirection: 'row', gap: 8 },
    rpeTile: {
      flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center',
      borderRadius: D.radius.md, borderWidth: 1, backgroundColor: c.card,
      minHeight: 52,
    },
    rpeTileNum: {
      fontSize: 17, fontWeight: '700' as const,
      color: c.mutedForeground, fontFamily: 'Inter_700Bold',
    },
    rpeTileNumSelected: { color: '#FFFFFF' },
    rpeLegend: {
      flexDirection: 'row', justifyContent: 'space-between', marginBottom: 28,
    },
    rpeLegendText: {
      fontSize: 11, color: c.mutedForeground, fontFamily: 'Inter_400Regular',
    },

    // Feeling cards
    feelingList:         { gap: 10, marginBottom: 16 },
    feelingCard: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      backgroundColor: c.card, borderRadius: D.radius.md, padding: 16,
      borderWidth: 1, borderColor: c.border,
    },
    feelingCardSelected: { borderColor: c.primary },
    feelingIconBox: {
      width: 40, height: 40, borderRadius: D.radius.md,
      backgroundColor: c.secondary, alignItems: 'center', justifyContent: 'center',
    },
    feelingIconBoxSelected: { backgroundColor: c.primary },
    feelingTextBox:         { flex: 1 },
    feelingLabel: {
      fontSize: 15, fontWeight: '600' as const,
      color: c.foreground, fontFamily: 'Inter_600SemiBold',
    },
    feelingLabelSelected: { color: c.primary },
    feelingDesc: {
      fontSize: 12, color: c.mutedForeground,
      fontFamily: 'Inter_400Regular', marginTop: 2, lineHeight: D.bodyLine,
    },

    // Pain safety card
    painCard: {
      flexDirection: 'row', gap: 10, alignItems: 'flex-start',
      backgroundColor: '#FF7A0015', borderRadius: D.radius.md,
      borderWidth: 1, borderColor: '#FF7A0040',
      padding: 14, marginBottom: 24,
    },
    painCardText: {
      flex: 1, fontSize: 13, color: c.foreground,
      fontFamily: 'Inter_400Regular', lineHeight: D.bodyLine,
    },

    // Notes — inputCard pattern
    notesInput: {
      backgroundColor: c.card, color: c.foreground, borderRadius: T.radius.md,
      padding: 16, fontSize: 15, borderWidth: 1, borderColor: c.border,
      fontFamily: 'Inter_400Regular', minHeight: 100,
    },
    charCount: {
      fontSize: 11, color: c.mutedForeground,
      textAlign: 'right' as const, marginTop: 6, marginBottom: 24,
      fontFamily: 'Inter_400Regular',
    },

    // Submit — PrimaryButton spec: T.radius.xl, height 60, pink shadow
    submitBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
      backgroundColor: c.primary, borderRadius: T.radius.xl, height: 60,
      shadowColor: T.colors.pink,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.35,
      shadowRadius: 12,
      elevation: 8,
    },
    submitBtnDisabled: { opacity: 0.5 },
    submitBtnText: {
      fontSize: 16, fontWeight: '600' as const,
      color: '#FFFFFF', fontFamily: 'Inter_600SemiBold',
    },
  });
}
