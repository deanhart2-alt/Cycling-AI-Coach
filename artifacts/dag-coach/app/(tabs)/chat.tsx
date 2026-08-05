/**
 * Chat screen — AI coach conversation.
 *
 * Colour rules:
 *   • Header avatar: DAG gradient circle (not solid orange)
 *   • Coach bubbles: #111111 surface with pink→orange left-accent strip
 *   • User bubbles: T.colors.pink (#FF008C) — never dark-red or crimson
 *   • Send button: DAG gradient when active, #1A1A1A when inactive
 *   • No red, no rgba-over-black tints, no crimson/maroon anywhere
 *
 * Input positioning:
 *   • Tab bar is position:absolute — its body is 49pt (iOS) / 56dp (Android)
 *     on top of the safe-area insets.  paddingBottom must clear BOTH.
 *   • TAB_BODY_HEIGHT + insets.bottom + 8 keeps the text field always visible
 *     above the tab bar when the keyboard is closed.
 *   • KeyboardAvoidingView (padding / height) pushes it above the keyboard.
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform, StyleSheet, ActivityIndicator,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  useFonts,
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
} from '@expo-google-fonts/inter';

import { useApp, ChatMessage } from '@/context/AppContext';
import { T } from '@/constants/theme';
import { CoachBubble, StatusBadge } from '@/components/dag';

// Body height of the bottom tab bar, excluding safe-area inset.
// Tab bar is position:absolute — paddingBottom must clear this + insets.bottom.
// iOS default bar = 49pt body; Android = 56dp.
const TAB_BODY_HEIGHT = Platform.select({ ios: 49, android: 56, default: 49 })!;

// ── Screen ────────────────────────────────────────────────────────────────────

export default function ChatScreen() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
  });
  const insets = useSafeAreaInsets();
  const { chatMessages: messages, sendMessage, isLoading } = useApp();

  const [text, setText]       = useState('');
  const listRef               = useRef<FlatList<ChatMessage>>(null);
  const inputRef              = useRef<TextInput>(null);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [messages.length]);

  async function handleSend() {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    setText('');
    await sendMessage(trimmed);
  }

  if (!fontsLoaded) return null;

  // Input must clear: safe-area bottom + tab bar body + 8pt gap above bar.
  const inputBottom = insets.bottom + TAB_BODY_HEIGHT + 8;

  return (
    <KeyboardAvoidingView
      style={[s.root, { backgroundColor: T.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      // On iOS: padding mode adds (keyboardHeight - offset) to the bottom,
      // lifting content exactly to the keyboard edge.  Offset = 0 is correct
      // when KAV is the root view (nothing above it outside the component).
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        {/* Gradient avatar — official DAG gradient, not a flat colour */}
        <LinearGradient
          colors={T.colors.gradient as [string, string, ...string[]]}
          locations={T.colors.gradientLocations}
          start={T.colors.gradientStart}
          end={T.colors.gradientEnd}
          style={s.headerAvatar}
        >
          <Text style={s.headerAvatarText}>D</Text>
        </LinearGradient>
        <View style={s.headerInfo}>
          <Text style={s.headerName}>DAG Coach</Text>
          <StatusBadge label="Online" dot />
        </View>
      </View>

      {/* ── Messages ────────────────────────────────────────────────────── */}
      {messages.length === 0 ? (
        <View style={s.empty}>
          {/* Large gradient avatar for the empty state */}
          <LinearGradient
            colors={T.colors.gradient as [string, string, ...string[]]}
            locations={T.colors.gradientLocations}
            start={T.colors.gradientStart}
            end={T.colors.gradientEnd}
            style={s.emptyAvatar}
          >
            <Text style={s.emptyAvatarText}>D</Text>
          </LinearGradient>
          <Text style={s.emptyTitle}>Your DAG Coach</Text>
          <Text style={s.emptySub}>
            Ask me anything about your training — pacing, recovery, nutrition, goals.
          </Text>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={m => m.id}
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <CoachBubble
              role={item.role as 'coach' | 'user'}
              content={item.content}
              timestamp={item.timestamp}
            />
          )}
          ListFooterComponent={
            isLoading ? (
              <View style={s.typingRow}>
                <LinearGradient
                  colors={T.colors.gradient as [string, string, ...string[]]}
                  locations={T.colors.gradientLocations}
                  start={T.colors.gradientStart}
                  end={T.colors.gradientEnd}
                  style={s.typingAvatar}
                >
                  <Text style={s.typingAvatarText}>D</Text>
                </LinearGradient>
                {/* Typing bubble matches coach bubble style */}
                <View style={s.typingBubble}>
                  <LinearGradient
                    colors={[T.colors.pink, T.colors.orange] as [string, string]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={s.typingAccent}
                  />
                  <View style={s.typingContent}>
                    <ActivityIndicator size="small" color={T.colors.orange} />
                  </View>
                </View>
              </View>
            ) : null
          }
        />
      )}

      {/* ── Input — fixed above tab bar; rises with keyboard ───────────── */}
      <View style={[s.inputRow, { paddingBottom: inputBottom }]}>
        <TextInput
          ref={inputRef}
          style={s.input}
          value={text}
          onChangeText={setText}
          placeholder="Message your coach…"
          placeholderTextColor={T.colors.textDim}
          multiline
          maxLength={500}
          returnKeyType="send"
          onSubmitEditing={handleSend}
          blurOnSubmit={false}
        />
        {/* Gradient send button when active; dim orange surface when inactive */}
        <TouchableOpacity
          style={s.sendBtnOuter}
          onPress={handleSend}
          disabled={!text.trim() || isLoading}
          activeOpacity={0.8}
        >
          {text.trim() ? (
            <LinearGradient
              colors={T.colors.gradient as [string, string, ...string[]]}
              locations={T.colors.gradientLocations}
              start={T.colors.gradientStart}
              end={T.colors.gradientEnd}
              style={s.sendBtnInner}
            >
              <Feather name="send" size={17} color={T.colors.white} />
            </LinearGradient>
          ) : (
            <View style={[s.sendBtnInner, s.sendBtnInactive]}>
              <Feather name="send" size={17} color={T.colors.textDim} />
            </View>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: { flex: 1 },

  // Header — no hairline border; spacing provides separation
  header: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               T.space.md,
    paddingHorizontal: T.space.lg,
    paddingBottom:     T.space.lg,
  },
  headerAvatar: {
    width:          42,
    height:         42,
    borderRadius:   21,
    alignItems:     'center',
    justifyContent: 'center',
  },
  headerAvatarText: {
    fontSize:   16,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  headerInfo: { gap: 3 },
  headerName: {
    ...T.type.body,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
    lineHeight: 18,
  },

  // Empty state
  empty: {
    flex:              1,
    alignItems:        'center',
    justifyContent:    'center',
    gap:               T.space.md,
    paddingHorizontal: 40,
  },
  emptyAvatar: {
    width:          72,
    height:         72,
    borderRadius:   36,
    alignItems:     'center',
    justifyContent: 'center',
    marginBottom:   T.space.sm,
  },
  emptyAvatarText: {
    fontSize:   28,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  emptyTitle: { ...T.type.heading, textAlign: 'center' },
  emptySub:   { ...T.type.body, textAlign: 'center', color: T.colors.textMuted, lineHeight: 22 },

  // Messages list
  list: { paddingVertical: T.space.lg },

  // Typing indicator — matches coach bubble structure
  typingRow: {
    flexDirection:     'row',
    alignItems:        'flex-end',
    gap:               T.space.sm,
    paddingHorizontal: T.space.lg,
    marginBottom:      T.space.md,
  },
  typingAvatar: {
    width:          30,
    height:         30,
    borderRadius:   15,
    alignItems:     'center',
    justifyContent: 'center',
  },
  typingAvatarText: {
    fontSize:   12,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  typingBubble: {
    flexDirection:          'row',
    backgroundColor:        '#111111',
    borderRadius:           T.radius.md,
    borderBottomLeftRadius: T.radius.xs,
    overflow:               'hidden',
    minWidth:               60,
  },
  typingAccent: {
    width: 4,
  },
  typingContent: {
    flex:           1,
    padding:        T.space.md,
    alignItems:     'center',
    justifyContent: 'center',
  },

  // Input area — no top hairline; orange-tinted surface
  inputRow: {
    flexDirection:     'row',
    alignItems:        'flex-end',
    gap:               T.space.sm,
    paddingHorizontal: T.space.lg,
    paddingTop:        T.space.sm,
  },
  input: {
    flex:              1,
    backgroundColor:   '#151515',
    borderRadius:      T.radius.lg,
    paddingHorizontal: T.space.md,
    paddingVertical:   T.space.sm,
    color:             T.colors.white,
    fontFamily:        'Inter_400Regular',
    fontSize:          15,
    maxHeight:         100,
    minHeight:         44,
  },

  // Send button — gradient outer/inner for clean overflow clipping
  sendBtnOuter: {
    width:        44,
    height:       44,
    borderRadius: T.radius.md,
    overflow:     'hidden',
  },
  sendBtnInner: {
    width:          44,
    height:         44,
    alignItems:     'center',
    justifyContent: 'center',
  },
  sendBtnInactive: {
    backgroundColor: '#1A1A1A',
  },
});
