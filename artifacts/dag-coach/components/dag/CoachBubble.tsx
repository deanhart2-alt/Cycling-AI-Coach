/**
 * CoachBubble — a single chat message bubble.
 *
 * Roles:
 *   coach → dark surface (#1A1A1A) with orange left-accent bar
 *   user  → pink surface (user's expressive action)
 *
 * Bubbles have generous padding and max-width for comfortable reading.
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
    marginBottom:      T.space.md,
    paddingHorizontal: T.space.lg,
  },
  coachAvatar: {
    width:           32,
    height:          32,
    borderRadius:    16,
    backgroundColor: T.colors.orange,
    alignItems:      'center',
    justifyContent:  'center',
    marginBottom:    2,
    flexShrink:      0,
  },
  coachAvatarText: {
    fontSize:   13,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  coachWrap: { flex: 1, alignItems: 'flex-start' },
  coachBubble: {
    backgroundColor:        '#1C1C1C',
    borderRadius:           T.radius.md,
    borderBottomLeftRadius: T.radius.xs,
    paddingVertical:        T.space.md,
    paddingHorizontal:      T.space.md,
    borderLeftWidth:        3,
    borderLeftColor:        T.colors.orange,
    maxWidth:               '100%',
  },
  coachText: {
    fontSize:   14,
    fontFamily: 'Inter_400Regular',
    color:      T.colors.white,
    lineHeight: 21,
  },

  // ── User ─────────────────────────────────────────────────────────────────
  userRow: {
    flexDirection:     'row',
    justifyContent:    'flex-end',
    marginBottom:      T.space.md,
    paddingHorizontal: T.space.lg,
  },
  userWrap: { alignItems: 'flex-end', maxWidth: '78%' },
  userBubble: {
    backgroundColor:         T.colors.pink,
    borderRadius:            T.radius.md,
    borderBottomRightRadius: T.radius.xs,
    paddingVertical:         T.space.md,
    paddingHorizontal:       T.space.md,
  },
  userText: {
    fontSize:   14,
    fontFamily: 'Inter_500Medium',
    fontWeight: '500' as const,
    color:      T.colors.white,
    lineHeight: 21,
  },

  // ── Shared ───────────────────────────────────────────────────────────────
  time: {
    fontSize:   11,
    fontFamily: 'Inter_400Regular',
    color:      T.colors.textDim,
    marginTop:  T.space.xs,
  },
  timeRight: { alignSelf: 'flex-end' },
});
