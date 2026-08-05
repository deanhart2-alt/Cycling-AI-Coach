/**
 * CoachBubble — a single chat message bubble.
 *
 * Roles:
 *   coach → dark surface (#1A1A1A) with orange left-accent bar
 *   user  → pink surface (pink = interactive / expressive action)
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { T } from '@/constants/theme';
import { formatTime } from './helpers';

interface CoachBubbleProps {
  role:       'coach' | 'user';
  content:    string;
  timestamp?: number;
}

export function CoachBubble({ role, content, timestamp }: CoachBubbleProps) {
  if (role === 'coach') {
    return (
      <View style={s.coachRow}>
        <View style={s.coachAvatar}>
          <Text style={s.coachAvatarText}>D</Text>
        </View>
        <View style={s.coachWrap}>
          <View style={s.coachBubble}>
            <Text style={s.coachText}>{content}</Text>
          </View>
          {timestamp ? <Text style={s.time}>{formatTime(timestamp)}</Text> : null}
        </View>
      </View>
    );
  }

  return (
    <View style={s.userRow}>
      <View style={s.userWrap}>
        <View style={s.userBubble}>
          <Text style={s.userText}>{content}</Text>
        </View>
        {timestamp ? <Text style={[s.time, s.timeRight]}>{formatTime(timestamp)}</Text> : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  // ── Coach ───────────────────────────────────────────────────────────────
  coachRow: {
    flexDirection:     'row',
    alignItems:        'flex-end',
    gap:               8,
    marginBottom:      T.space.md,
    paddingHorizontal: T.space.lg,
  },
  coachAvatar: {
    width:           30,
    height:          30,
    borderRadius:    15,
    backgroundColor: T.colors.orange,   // orange surface — not interactive
    alignItems:      'center',
    justifyContent:  'center',
    marginBottom:    2,
  },
  coachAvatarText: {
    fontSize:   13,
    fontWeight: '700',
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  coachWrap:   { flex: 1, alignItems: 'flex-start' },
  coachBubble: {
    backgroundColor:       '#1A1A1A',
    borderRadius:          T.radius.md,
    borderBottomLeftRadius: T.radius.xs,
    padding:               T.space.md,
    borderLeftWidth:       3,
    borderLeftColor:       T.colors.orange,
  },
  coachText: {
    fontSize:   14,
    fontFamily: 'Inter_400Regular',
    color:      T.colors.white,
    lineHeight: 20,
  },

  // ── User ────────────────────────────────────────────────────────────────
  userRow: {
    flexDirection:     'row',
    justifyContent:    'flex-end',
    marginBottom:      T.space.md,
    paddingHorizontal: T.space.lg,
  },
  userWrap:   { alignItems: 'flex-end', maxWidth: '80%' },
  userBubble: {
    backgroundColor:        T.colors.pink,
    borderRadius:           T.radius.md,
    borderBottomRightRadius: T.radius.xs,
    padding:                T.space.md,
  },
  userText: {
    fontSize:   14,
    fontFamily: 'Inter_500Medium',
    fontWeight: '500',
    color:      T.colors.white,
    lineHeight: 20,
  },

  // ── Shared ──────────────────────────────────────────────────────────────
  time: {
    fontSize:   10,
    fontFamily: 'Inter_400Regular',
    color:      T.colors.textDim,
    marginTop:  4,
  },
  timeRight: { alignSelf: 'flex-end' },
});
