import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import {
  useFonts,
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
} from '@expo-google-fonts/inter';

import {
  useApp,
  type DailyCheckin,
  type EnergyLevel,
  type SleepQuality,
  type ReadinessLevel,
  type HealthFlag,
} from '@/context/AppContext';
import {
  WorkoutCard, SectionHeader, StatTile, formatDuration,
} from '@/components/dag';

// ── Hardcoded brand values — no token dependency ───────────────────────────────
const BG      = '#000000';  // page background — solid black
const ORANGE  = '#FF7A00';  // Base Power tile
const PINK    = '#FF00A8';  // interactive / pink accent
const YELLOW  = '#FFD400';  // status accent
const CARD_BG = '#111111';  // How Are You Feeling card
const WHITE   = '#FFFFFF';

// ── Check-in options ──────────────────────────────────────────────────────────

const CHECKIN_OPTIONS: { key: EnergyLevel; label: string; color: string }[] = [
  { key: 'great',       label: 'Ready to push',  color: PINK   },
  { key: 'good',        label: 'Feeling good',    color: ORANGE },
  { key: 'tired',       label: 'A bit tired',     color: YELLOW },
  { key: 'not_feeling', label: 'Need easy day',   color: '#666666' },
];

const SLEEP_OPTIONS: { key: SleepQuality; label: string }[] = [
  { key: 'poor', label: 'Poor' },
  { key: 'ok',   label: 'OK' },
  { key: 'good', label: 'Good' },
];

const LEVEL_OPTIONS: { key: ReadinessLevel; label: string }[] = [
  { key: 'low',      label: 'Low' },
  { key: 'moderate', label: 'Med' },
  { key: 'high',     label: 'High' },
];

const TIME_OPTIONS: { value: number | undefined; label: string }[] = [
  { value: undefined, label: 'Full' },
  { value: 30,        label: '30m' },
  { value: 45,        label: '45m' },
  { value: 60,        label: '60m' },
  { value: 90,        label: '90m' },
];

const HEALTH_OPTIONS: { key: HealthFlag; label: string }[] = [
  { key: 'none',           label: 'Well' },
  { key: 'mild_illness',   label: 'Mild cold' },
  { key: 'fever_or_sick',  label: 'Fever / sick' },
  { key: 'pain_or_injury', label: 'Pain' },
];

const DAILY_CYCLE_SYMPTOMS = [
  'Cramps',
  'Fatigue',
  'Poor sleep',
  'Low energy',
  'Headache',
  'Bloating',
];

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
  });
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    profile,
    getWorkoutForDate,
    isRideCompleted,
    todayCheckin,
    pendingProposal,
    saveDailyCheckin,
    clearDailyCheckin,
    applyWorkoutProposal,
    dismissWorkoutProposal,
  } = useApp();

  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const todayWorkout    = getWorkoutForDate(todayStr);
  const tomorrowWorkout = getWorkoutForDate(tomorrowStr);
  const todayDone       = todayWorkout ? isRideCompleted(todayWorkout.id) : false;
  const name            = profile?.name?.split(' ')[0] ?? 'Rider';

  const [detailsOpen, setDetailsOpen] = useState(false);

  async function handleEnergySelect(energy: EnergyLevel) {
    const next: DailyCheckin = {
      ...(todayCheckin ?? { date: todayStr, energy }),
      date: todayStr,
      energy,
    };
    await saveDailyCheckin(next);
  }

  async function updateCheckinField(patch: Partial<DailyCheckin>) {
    if (!todayCheckin) return;
    await saveDailyCheckin({
      ...todayCheckin,
      ...patch,
      date: todayStr,
    });
  }

  async function toggleCycleSymptom(symptom: string) {
    if (!todayCheckin) return;
    const current = todayCheckin.cycleSymptoms ?? [];
    const next = current.includes(symptom)
      ? current.filter(s => s !== symptom)
      : [...current, symptom];
    await updateCheckinField({ cycleSymptoms: next });
  }

  async function handleClearCheckin() {
    setDetailsOpen(false);
    await clearDailyCheckin();
  }

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: BG, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={ORANGE} />
      </View>
    );
  }

  const selectedOption = CHECKIN_OPTIONS.find(o => o.key === todayCheckin?.energy);

  // Compact summary of extra logged readiness details
  const detailSummaryParts: string[] = [];
  if (todayCheckin?.sleep) detailSummaryParts.push(`Sleep: ${todayCheckin.sleep}`);
  if (todayCheckin?.fatigue) detailSummaryParts.push(`Fatigue: ${todayCheckin.fatigue}`);
  if (todayCheckin?.stress) detailSummaryParts.push(`Stress: ${todayCheckin.stress}`);
  if (todayCheckin?.availableMins) detailSummaryParts.push(`${todayCheckin.availableMins}m window`);
  if (todayCheckin?.healthFlag && todayCheckin.healthFlag !== 'none') {
    const hOpt = HEALTH_OPTIONS.find(h => h.key === todayCheckin.healthFlag);
    if (hOpt) detailSummaryParts.push(hOpt.label);
  }
  if (todayCheckin?.cycleSymptoms && todayCheckin.cycleSymptoms.length > 0) {
    detailSummaryParts.push(`Symptoms: ${todayCheckin.cycleSymptoms.join(', ')}`);
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: BG }}
      contentContainerStyle={[s.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 96 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>{greeting()}</Text>
          <Text style={s.name}>{name}</Text>
        </View>
        {profile && (
          <StatTile
            value={`${profile.ftp}w`}
            label="BASE"
            style={s.ftpTile}
          />
        )}
      </View>

      {/* ── Today's Ride ────────────────────────────────────────────────── */}
      <SectionHeader label="TODAY'S RIDE" style={s.sectionGap} />
      <WorkoutCard
        workout={todayWorkout ?? null}
        isToday
        isDone={todayDone}
        onPress={() => router.push('/todays-ride')}
      />

      {/* ── Adaptive Suggestion (requires explicit rider confirmation) ──── */}
      {pendingProposal && pendingProposal.status === 'pending' && (
        <View style={s.proposalCard}>
          <View style={s.proposalHeader}>
            <Feather name="sliders" size={14} color={ORANGE} />
            <Text style={s.proposalBadge}>ADAPTIVE SUGGESTION</Text>
          </View>
          <Text style={s.proposalTitle}>{pendingProposal.title}</Text>
          <Text style={s.proposalReason}>{pendingProposal.reason}</Text>
          {pendingProposal.safetyNotice ? (
            <Text style={s.proposalSafety}>{pendingProposal.safetyNotice}</Text>
          ) : null}
          <View style={s.proposalActions}>
            <TouchableOpacity
              style={s.proposalApplyBtn}
              onPress={() => applyWorkoutProposal(pendingProposal)}
              activeOpacity={0.85}
            >
              <Text style={s.proposalApplyText}>Apply Change</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.proposalDismissBtn}
              onPress={() => dismissWorkoutProposal(pendingProposal.id)}
              activeOpacity={0.8}
            >
              <Text style={s.proposalDismissText}>Keep Plan</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── How Are You Feeling? ────────────────────────────────────────── */}
      <SectionHeader label="HOW ARE YOU FEELING?" style={s.sectionGap} />
      {/* backgroundColor: #111111 — black card, no red, no rgba overlay */}
      <View style={s.checkinCard}>
        {todayCheckin && selectedOption ? (
          <>
            <View style={s.checkinDone}>
              <View style={[s.dot, { backgroundColor: selectedOption.color }]} />
              <Text style={s.checkinDoneLabel}>{selectedOption.label}</Text>
              <TouchableOpacity onPress={handleClearCheckin}>
                <Text style={s.changeLink}>Change</Text>
              </TouchableOpacity>
            </View>

            {detailSummaryParts.length > 0 && !detailsOpen && (
              <Text style={s.detailSummary}>{detailSummaryParts.join(' · ')}</Text>
            )}

            <TouchableOpacity
              style={s.detailsToggle}
              onPress={() => setDetailsOpen(o => !o)}
              activeOpacity={0.75}
            >
              <Text style={s.detailsToggleText}>
                {detailsOpen
                  ? 'Hide readiness details'
                  : 'Add sleep, fatigue, stress or time available'}
              </Text>
              <Feather
                name={detailsOpen ? 'chevron-up' : 'chevron-down'}
                size={14}
                color="rgba(255,255,255,0.45)"
              />
            </TouchableOpacity>

            {detailsOpen && (
              <View style={s.detailsBody}>
                {/* Sleep */}
                <Text style={s.detailLabel}>SLEEP</Text>
                <View style={s.chipRow}>
                  {SLEEP_OPTIONS.map(opt => {
                    const active = todayCheckin.sleep === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        style={[s.chip, active && s.chipActive]}
                        onPress={() => updateCheckinField({ sleep: active ? undefined : opt.key })}
                      >
                        <Text style={[s.chipText, active && s.chipTextActive]}>{opt.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Fatigue */}
                <Text style={s.detailLabel}>FATIGUE</Text>
                <View style={s.chipRow}>
                  {LEVEL_OPTIONS.map(opt => {
                    const active = todayCheckin.fatigue === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        style={[s.chip, active && s.chipActive]}
                        onPress={() => updateCheckinField({ fatigue: active ? undefined : opt.key })}
                      >
                        <Text style={[s.chipText, active && s.chipTextActive]}>{opt.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Stress */}
                <Text style={s.detailLabel}>STRESS</Text>
                <View style={s.chipRow}>
                  {LEVEL_OPTIONS.map(opt => {
                    const active = todayCheckin.stress === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        style={[s.chip, active && s.chipActive]}
                        onPress={() => updateCheckinField({ stress: active ? undefined : opt.key })}
                      >
                        <Text style={[s.chipText, active && s.chipTextActive]}>{opt.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Time available */}
                <Text style={s.detailLabel}>TIME AVAILABLE TODAY</Text>
                <View style={s.chipRow}>
                  {TIME_OPTIONS.map(opt => {
                    const active = todayCheckin.availableMins === opt.value;
                    return (
                      <TouchableOpacity
                        key={opt.label}
                        style={[s.chip, active && s.chipActive]}
                        onPress={() => updateCheckinField({ availableMins: opt.value })}
                      >
                        <Text style={[s.chipText, active && s.chipTextActive]}>{opt.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Health / illness safeguard */}
                <Text style={s.detailLabel}>HEALTH CHECK</Text>
                <View style={s.chipRow}>
                  {HEALTH_OPTIONS.map(opt => {
                    const active = (todayCheckin.healthFlag ?? 'none') === opt.key;
                    return (
                      <TouchableOpacity
                        key={opt.key}
                        style={[s.chip, active && s.chipActive]}
                        onPress={() => updateCheckinField({ healthFlag: opt.key })}
                      >
                        <Text style={[s.chipText, active && s.chipTextActive]}>{opt.label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Optional menstrual cycle symptom feedback (symptom-led, only if enabled) */}
                {profile?.cycleAwareCoaching && (
                  <>
                    <Text style={s.detailLabel}>CYCLE SYMPTOMS TODAY (OPTIONAL)</Text>
                    <View style={s.chipRow}>
                      {DAILY_CYCLE_SYMPTOMS.map(sym => {
                        const active = (todayCheckin.cycleSymptoms ?? []).includes(sym);
                        return (
                          <TouchableOpacity
                            key={sym}
                            style={[s.chip, active && s.chipActive]}
                            onPress={() => toggleCycleSymptom(sym)}
                          >
                            <Text style={[s.chipText, active && s.chipTextActive]}>{sym}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </>
                )}
              </View>
            )}
          </>
        ) : (
          <>
            <Text style={s.checkinPrompt}>Log your energy before you ride.</Text>
            {CHECKIN_OPTIONS.map((opt, i) => (
              <TouchableOpacity
                key={opt.key}
                style={[s.checkinRow, i < CHECKIN_OPTIONS.length - 1 && s.checkinDivider]}
                onPress={() => handleEnergySelect(opt.key)}
                activeOpacity={0.7}
              >
                <View style={[s.dot, { backgroundColor: opt.color }]} />
                <Text style={s.checkinLabel}>{opt.label}</Text>
                <Feather name="chevron-right" size={14} color="rgba(255,255,255,0.35)" />
              </TouchableOpacity>
            ))}
          </>
        )}
      </View>

      {/* ── Tomorrow ───────────────────────────────────────────────────── */}
      {tomorrowWorkout && (
        <>
          <SectionHeader label="TOMORROW" style={s.sectionGap} />
          <TouchableOpacity
            onPress={() => router.push('/planner')}
            activeOpacity={0.8}
            style={s.tomorrowCard}
          >
            <View style={s.tomorrowInner}>
              <View style={s.accentBar} />
              <View style={s.tomorrowInfo}>
                <Text style={s.tomorrowType}>
                  {tomorrowWorkout.type.toUpperCase()}
                </Text>
                <Text style={s.tomorrowTitle}>{tomorrowWorkout.title}</Text>
                <Text style={s.tomorrowMeta}>
                  {formatDuration(tomorrowWorkout.durationMins)} · TSS {tomorrowWorkout.tss}
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color="rgba(255,255,255,0.35)" />
            </View>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  content: { paddingHorizontal: 20 },

  // Header
  header: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
    marginBottom:   32,
  },
  greeting: {
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.55)',
    lineHeight: 16,
  },
  name: {
    fontSize:   28,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      WHITE,
    lineHeight: 34,
  },

  // Base Power tile — solid #FF7A00, hardcoded
  ftpTile: {
    flex:            undefined,
    minWidth:        72,
    maxWidth:        80,
    backgroundColor: '#FF7A00',
  },

  // Section spacing
  sectionGap: { marginTop: 32, marginBottom: 8 },

  // Adaptive suggestion card
  proposalCard: {
    marginTop:       14,
    backgroundColor: CARD_BG,
    borderRadius:    20,
    borderWidth:     1,
    borderColor:     'rgba(255,122,0,0.32)',
    padding:         16,
    gap:             8,
  },
  proposalHeader: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           6,
  },
  proposalBadge: {
    fontSize:      10,
    fontFamily:    'Inter_700Bold',
    fontWeight:    '700' as const,
    letterSpacing: 0.8,
    color:         ORANGE,
  },
  proposalTitle: {
    fontSize:   15,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
    color:      WHITE,
    lineHeight: 22,
  },
  proposalReason: {
    fontSize:   13,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.65)',
    lineHeight: 19,
  },
  proposalSafety: {
    fontSize:        12,
    fontFamily:      'Inter_500Medium',
    color:           YELLOW,
    lineHeight:      18,
    backgroundColor: 'rgba(255,212,0,0.08)',
    padding:         10,
    borderRadius:    10,
  },
  proposalActions: {
    flexDirection: 'row',
    gap:           10,
    marginTop:     4,
  },
  proposalApplyBtn: {
    flex:            1,
    backgroundColor: ORANGE,
    borderRadius:    12,
    paddingVertical: 11,
    alignItems:      'center',
  },
  proposalApplyText: {
    fontSize:   13,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
    color:      WHITE,
  },
  proposalDismissBtn: {
    flex:            1,
    backgroundColor: '#1C1C1C',
    borderRadius:    12,
    paddingVertical: 11,
    alignItems:      'center',
  },
  proposalDismissText: {
    fontSize:   13,
    fontFamily: 'Inter_500Medium',
    color:      'rgba(255,255,255,0.65)',
  },

  // How Are You Feeling card — #111111, no rgba, no red
  checkinCard: {
    backgroundColor: CARD_BG,
    borderRadius:    20,
    padding:         16,
    marginBottom:    8,
  },
  checkinPrompt: {
    fontSize:          12,
    fontFamily:        'Inter_400Regular',
    color:             'rgba(255,255,255,0.55)',
    marginBottom:      8,
    paddingHorizontal: 4,
    lineHeight:        16,
  },
  checkinRow: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               12,
    paddingVertical:   16,
    paddingHorizontal: 4,
  },
  checkinDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  dot: {
    width: 10, height: 10, borderRadius: 5,
  },
  checkinLabel: {
    flex:       1,
    fontSize:   15,
    fontFamily: 'Inter_400Regular',
    color:      WHITE,
    lineHeight: 22,
  },
  checkinDone: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               10,
    paddingVertical:   4,
    paddingHorizontal: 4,
  },
  checkinDoneLabel: {
    flex:       1,
    fontSize:   15,
    fontFamily: 'Inter_400Regular',
    color:      WHITE,
    lineHeight: 22,
  },
  changeLink: {
    fontSize:   12,
    fontFamily: 'Inter_600SemiBold',
    color:      PINK,
    lineHeight: 16,
  },
  detailSummary: {
    fontSize:          12,
    fontFamily:        'Inter_400Regular',
    color:             'rgba(255,255,255,0.55)',
    marginTop:         8,
    paddingHorizontal: 4,
    lineHeight:        17,
  },
  detailsToggle: {
    flexDirection:     'row',
    alignItems:        'center',
    justifyContent:    'space-between',
    marginTop:         12,
    paddingTop:        12,
    paddingHorizontal: 4,
    borderTopWidth:    StyleSheet.hairlineWidth,
    borderTopColor:    'rgba(255,255,255,0.08)',
  },
  detailsToggleText: {
    fontSize:   12,
    fontFamily: 'Inter_500Medium',
    color:      'rgba(255,255,255,0.6)',
  },
  detailsBody: {
    marginTop:         12,
    paddingHorizontal: 4,
    gap:               8,
  },
  detailLabel: {
    fontSize:      10,
    fontFamily:    'Inter_700Bold',
    fontWeight:    '700' as const,
    letterSpacing: 0.7,
    color:         'rgba(255,255,255,0.45)',
    marginTop:     4,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical:   7,
    borderRadius:      10,
    backgroundColor:   '#1B1B1B',
    borderWidth:       1,
    borderColor:       'rgba(255,255,255,0.08)',
  },
  chipActive: {
    backgroundColor: 'rgba(255,122,0,0.16)',
    borderColor:     ORANGE,
  },
  chipText: {
    fontSize:   12,
    fontFamily: 'Inter_500Medium',
    color:      'rgba(255,255,255,0.7)',
  },
  chipTextActive: {
    color:      WHITE,
    fontFamily: 'Inter_600SemiBold',
  },

  // Tomorrow card — #111111
  tomorrowCard: {
    backgroundColor: CARD_BG,
    borderRadius:    20,
    marginBottom:    8,
    overflow:        'hidden',
  },
  tomorrowInner: {
    flexDirection: 'row',
    alignItems:    'center',
    padding:       16,
    gap:           16,
  },
  accentBar: {
    width:           3,
    alignSelf:       'stretch',
    borderRadius:    2,
    backgroundColor: ORANGE,
  },
  tomorrowInfo: { flex: 1 },
  tomorrowType: {
    fontSize:      10,
    fontFamily:    'Inter_700Bold',
    fontWeight:    '700' as const,
    letterSpacing: 0.8,
    color:         'rgba(255,255,255,0.55)',
    marginBottom:  2,
  },
  tomorrowTitle: {
    fontSize:   15,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
    color:      WHITE,
    lineHeight: 22,
  },
  tomorrowMeta: {
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    color:      'rgba(255,255,255,0.55)',
    marginTop:  2,
    lineHeight: 16,
  },
});
