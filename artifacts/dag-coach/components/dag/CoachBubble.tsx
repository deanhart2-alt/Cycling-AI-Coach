/**
 * CoachBubble — a single chat message bubble.
 *
 * Roles:
 *   coach → #111111 surface with solid T.colors.orange left-accent bar
 *   user  → T.colors.orange bubble (#FF7A00) — orange is unambiguously brand,
 *           never renders as red on any Android colour profile
 *
 * Colour tokens used — all from T:
 *   T.colors.gradient  — coach avatar (pink→orange→yellow left-to-right)
 *   T.colors.orange    — accent bar, user bubble background (#FF7A00)
 *   T.colors.white     — all text
 *   T.colors.textDim   — timestamps (muted, small)
 *   #111111            — coach bubble surface (hardcoded, not rgba-over-black)
 *
 * No pink gradient stops on message bars (eliminates reddish appearance on
 * Android screens that render #FF008C with a red cast).
 */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { T } from '@/constants/theme';
import type { ProposedWorkoutChange } from '@/utils/adaptiveEngine';
import { formatTime } from './helpers';

// Vivid coach gradient — hot pink → coral → amber → bright yellow.
// Defined locally; y:0 start/end ensures the full sweep renders on circular elements.
const CG_COLORS    = ['#FF007A', '#FF174D', '#FF6A00', '#FFD400'] as [string, string, string, string];
const CG_LOCATIONS = [0, 0.33, 0.66, 1.0] as [number, number, number, number];
const CG_H_START   = { x: 0, y: 0 };
const CG_H_END     = { x: 1, y: 0 };
const CG_V_START   = { x: 0, y: 0 };
const CG_V_END     = { x: 0, y: 1 };

interface CoachBubbleProps {
  role:               'coach' | 'user';
  content:            string;
  timestamp?:         number;
  proposedChange?:    ProposedWorkoutChange;
  onApplyProposal?:   (proposal: ProposedWorkoutChange) => void;
  onDismissProposal?: (proposalId: string) => void;
}

export function CoachBubble({
  role,
  content,
  timestamp,
  proposedChange,
  onApplyProposal,
  onDismissProposal,
}: CoachBubbleProps) {

  if (role === 'coach') {
    return (
      <View style={s.coachRow}>
        {/* Gradient avatar — official DAG gradient, not a solid colour */}
        <LinearGradient
          colors={CG_COLORS}
          locations={CG_LOCATIONS}
          start={CG_H_START}
          end={CG_H_END}
          style={s.coachAvatar}
        >
          <Text style={s.coachAvatarText}>D</Text>
        </LinearGradient>

        <View style={s.coachWrap}>
          <View style={s.coachBubble}>
            {/* Gradient accent bar — hot pink→coral→amber→yellow, top→bottom */}
            <LinearGradient
              colors={CG_COLORS}
              locations={CG_LOCATIONS}
              start={CG_V_START}
              end={CG_V_END}
              style={s.accentBar}
            />
            <View style={s.coachContent}>
              <Text style={s.coachText}>{content}</Text>
            </View>
          </View>

          {proposedChange ? (
            <View style={s.proposalCard}>
              <View style={s.proposalHeader}>
                <Feather name="sliders" size={13} color={T.colors.orange} />
                <Text style={s.proposalBadge}>PROPOSED CHANGE</Text>
              </View>
              <Text style={s.proposalTitle}>{proposedChange.title}</Text>
              <Text style={s.proposalReason}>{proposedChange.reason}</Text>
              {proposedChange.safetyNotice ? (
                <Text style={s.proposalSafety}>{proposedChange.safetyNotice}</Text>
              ) : null}

              {proposedChange.status === 'pending' ? (
                <View style={s.proposalActions}>
                  <TouchableOpacity
                    style={s.proposalApplyBtn}
                    onPress={() => onApplyProposal?.(proposedChange)}
                    activeOpacity={0.85}
                  >
                    <Text style={s.proposalApplyText}>Apply Change</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={s.proposalDismissBtn}
                    onPress={() => onDismissProposal?.(proposedChange.id)}
                    activeOpacity={0.8}
                  >
                    <Text style={s.proposalDismissText}>Keep Plan</Text>
                  </TouchableOpacity>
                </View>
              ) : proposedChange.status === 'accepted' ? (
                <View style={s.proposalStatusRow}>
                  <Feather name="check-circle" size={13} color={T.colors.orange} />
                  <Text style={s.proposalStatusAccepted}>Applied to your plan</Text>
                </View>
              ) : (
                <Text style={s.proposalStatusDismissed}>Kept original plan</Text>
              )}
            </View>
          ) : null}

          {timestamp ? <Text style={s.time}>{formatTime(timestamp)}</Text> : null}
        </View>
      </View>
    );
  }

  // User bubble — full pink→orange→yellow gradient
  return (
    <View style={s.userRow}>
      <View style={s.userWrap}>
        <LinearGradient
          colors={CG_COLORS}
          locations={CG_LOCATIONS}
          start={CG_H_START}
          end={CG_H_END}
          style={s.userBubble}
        >
          <Text style={s.userText}>{content}</Text>
        </LinearGradient>
        {timestamp ? (
          <Text style={[s.time, s.timeRight]}>{formatTime(timestamp)}</Text>
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({

  // ── Coach ────────────────────────────────────────────────────────────────
  coachRow: {
    flexDirection:     'row',
    alignItems:        'flex-end',
    gap:               T.space.sm,
    marginBottom:      6,                // reduced from 16 — tighter message spacing
    paddingHorizontal: T.space.lg,
  },
  coachAvatar: {
    width:          28,
    height:         28,
    borderRadius:   14,
    alignItems:     'center',
    justifyContent: 'center',
    marginBottom:   2,
    flexShrink:     0,
  },
  coachAvatarText: {
    fontSize:   11,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  coachWrap: { flex: 1, alignItems: 'flex-start' },

  coachBubble: {
    flexDirection:          'row',
    backgroundColor:        '#111111',    // charcoal — never rgba-over-black
    borderRadius:           T.radius.md,
    borderBottomLeftRadius: T.radius.xs,
    overflow:               'hidden',
    maxWidth:               '100%',
  },
  // Gradient accent bar — pink→orange→yellow, top→bottom (LinearGradient handles colour)
  accentBar: {
    width: 4,
  },
  coachContent: {
    flex:              1,
    paddingVertical:   12,
    paddingHorizontal: T.space.md,
  },
  coachText: {
    fontSize:   14,
    fontFamily: 'Inter_400Regular',
    color:      T.colors.white,
    lineHeight: 20,
  },

  // ── User ─────────────────────────────────────────────────────────────────
  userRow: {
    flexDirection:     'row',
    justifyContent:    'flex-end',
    marginBottom:      6,                // reduced from 16 — tighter spacing
    paddingHorizontal: T.space.lg,
  },
  userWrap: { alignItems: 'flex-end', maxWidth: '78%' },
  userBubble: {
    borderRadius:            T.radius.md,
    borderBottomRightRadius: T.radius.xs,
    paddingVertical:         12,
    paddingHorizontal:       T.space.md,
  },
  userText: {
    fontSize:   14,
    fontFamily: 'Inter_500Medium',
    fontWeight: '500' as const,
    color:      T.colors.white,
    lineHeight: 20,
  },

  // ── Shared ───────────────────────────────────────────────────────────────
  time: {
    fontSize:   10,                        // reduced from 11 — smaller timestamp
    fontFamily: 'Inter_400Regular',
    color:      T.colors.textDim,          // rgba(255,255,255,0.35) — muted
    marginTop:  3,
  },
  timeRight: { alignSelf: 'flex-end' },

  // ── Proposed workout change confirmation card ────────────────────────────
  proposalCard: {
    marginTop:         8,
    backgroundColor:   '#141414',
    borderRadius:      T.radius.md,
    borderWidth:       1,
    borderColor:       'rgba(255,122,0,0.28)',
    padding:           12,
    width:             '100%',
    gap:               6,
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
    color:         T.colors.orange,
  },
  proposalTitle: {
    fontSize:   14,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
    color:      T.colors.white,
    lineHeight: 20,
  },
  proposalReason: {
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    color:      T.colors.textMuted,
    lineHeight: 18,
  },
  proposalSafety: {
    fontSize:        12,
    fontFamily:      'Inter_500Medium',
    color:           '#FFD400',
    lineHeight:      17,
    backgroundColor: 'rgba(255,212,0,0.08)',
    padding:         8,
    borderRadius:    8,
  },
  proposalActions: {
    flexDirection: 'row',
    gap:           8,
    marginTop:     4,
  },
  proposalApplyBtn: {
    flex:            1,
    backgroundColor: T.colors.orange,
    borderRadius:    10,
    paddingVertical: 9,
    alignItems:      'center',
    justifyContent:  'center',
  },
  proposalApplyText: {
    fontSize:   13,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
    color:      T.colors.white,
  },
  proposalDismissBtn: {
    flex:            1,
    backgroundColor: '#1E1E1E',
    borderRadius:    10,
    paddingVertical: 9,
    alignItems:      'center',
    justifyContent:  'center',
  },
  proposalDismissText: {
    fontSize:   13,
    fontFamily: 'Inter_500Medium',
    color:      T.colors.textMuted,
  },
  proposalStatusRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           6,
    marginTop:     2,
  },
  proposalStatusAccepted: {
    fontSize:   12,
    fontFamily: 'Inter_600SemiBold',
    color:      T.colors.orange,
  },
  proposalStatusDismissed: {
    fontSize:   12,
    fontFamily: 'Inter_400Regular',
    color:      T.colors.textDim,
    marginTop:  2,
  },
});
