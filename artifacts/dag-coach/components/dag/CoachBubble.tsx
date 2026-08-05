/**
 * CoachBubble — a single chat message bubble.
 *
 * Roles:
 *   coach → warm orange-tinted surface with pink-to-orange gradient left-accent strip
 *   user  → bright DAG Pink (never dark red or crimson)
 *
 * Avatar is a gradient circle (pink → orange → yellow), not a solid colour.
 * All text is white.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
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
        {/* Gradient avatar — uses official DAG gradient, not a solid colour */}
        <LinearGradient
          colors={T.colors.gradient as [string, string, ...string[]]}
          locations={T.colors.gradientLocations}
          start={T.colors.gradientStart}
          end={T.colors.gradientEnd}
          style={s.coachAvatar}
        >
          <Text style={s.coachAvatarText}>D</Text>
        </LinearGradient>

        <View style={s.coachWrap}>
          {/* Orange-tinted bubble with pink-to-orange gradient left strip */}
          <View style={s.coachBubble}>
            <LinearGradient
              colors={[T.colors.pink, T.colors.orange] as [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={s.accentStrip}
            />
            <View style={s.coachContent}>
              <Text style={s.coachText}>{content}</Text>
            </View>
          </View>
          {timestamp ? <Text style={s.time}>{formatTime(timestamp)}</Text> : null}
        </View>
      </View>
    );
  }

  // User bubble — bright DAG Pink, never dark red or crimson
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
    width:          32,
    height:         32,
    borderRadius:   16,
    alignItems:     'center',
    justifyContent: 'center',
    marginBottom:   2,
    flexShrink:     0,
  },
  coachAvatarText: {
    fontSize:   13,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  coachWrap: { flex: 1, alignItems: 'flex-start' },

  // Bubble: warm orange-tinted surface, left gradient accent strip
  coachBubble: {
    flexDirection:          'row',
    backgroundColor:        'rgba(255, 106, 0, 0.22)',   // visible orange tint
    borderRadius:           T.radius.md,
    borderBottomLeftRadius: T.radius.xs,
    overflow:               'hidden',
    maxWidth:               '100%',
  },
  accentStrip: {
    width: 4,   // bold gradient strip: pink at top → orange at bottom
  },
  coachContent: {
    flex:              1,
    paddingVertical:   T.space.md,
    paddingHorizontal: T.space.md,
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
    backgroundColor:         T.colors.pink,   // bright DAG Pink — #FF0366 (logo-sampled)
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
