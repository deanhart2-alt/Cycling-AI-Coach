import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform, StyleSheet, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import {
  useFonts,
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
} from '@expo-google-fonts/inter';

import { useApp, ChatMessage } from '@/context/AppContext';
import { T } from '@/constants/theme';
import { CoachBubble, StatusBadge } from '@/components/dag';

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

  // Scroll to bottom when new messages arrive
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

  return (
    <KeyboardAvoidingView
      style={[s.root, { backgroundColor: T.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        <View style={s.headerAvatar}>
          <Text style={s.headerAvatarText}>D</Text>
        </View>
        <View style={s.headerInfo}>
          <Text style={s.headerName}>DAG Coach</Text>
          <StatusBadge label="Online" dot />
        </View>
      </View>

      {/* ── Messages ────────────────────────────────────────────────────── */}
      {messages.length === 0 ? (
        <View style={s.empty}>
          <View style={s.emptyAvatar}>
            <Text style={s.emptyAvatarText}>D</Text>
          </View>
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
                <View style={s.typingAvatar}>
                  <Text style={s.typingAvatarText}>D</Text>
                </View>
                <View style={s.typingBubble}>
                  <ActivityIndicator size="small" color={T.colors.orange} />
                </View>
              </View>
            ) : null
          }
        />
      )}

      {/* ── Input ───────────────────────────────────────────────────────── */}
      <View style={[s.inputRow, { paddingBottom: insets.bottom + 8 }]}>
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
        <TouchableOpacity
          style={[s.sendBtn, text.trim() ? s.sendBtnActive : s.sendBtnInactive]}
          onPress={handleSend}
          disabled={!text.trim() || isLoading}
          activeOpacity={0.8}
        >
          <Feather name="send" size={17} color={T.colors.white} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           T.space.md,
    paddingHorizontal: T.space.lg,
    paddingBottom: T.space.md,
    borderBottomWidth:  StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  headerAvatar: {
    width:           42,
    height:          42,
    borderRadius:    21,
    backgroundColor: T.colors.orange,   // orange surface — not interactive
    alignItems:      'center',
    justifyContent:  'center',
  },
  headerAvatarText: {
    fontSize:   16,
    fontWeight: '700',
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  headerInfo: { gap: 3 },
  headerName: {
    ...T.type.body,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600',
    lineHeight: 18,
  },

  // Empty state
  empty: {
    flex:            1,
    alignItems:      'center',
    justifyContent:  'center',
    gap:             T.space.md,
    paddingHorizontal: 40,
  },
  emptyAvatar: {
    width:           72,
    height:          72,
    borderRadius:    36,
    backgroundColor: T.colors.orange,
    alignItems:      'center',
    justifyContent:  'center',
    marginBottom:    T.space.sm,
  },
  emptyAvatarText: {
    fontSize:   28,
    fontWeight: '700',
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  emptyTitle: { ...T.type.heading, textAlign: 'center' },
  emptySub:   { ...T.type.body, textAlign: 'center', color: T.colors.textMuted, lineHeight: 22 },

  // Messages list
  list: { paddingVertical: T.space.lg },

  // Typing indicator
  typingRow: {
    flexDirection:     'row',
    alignItems:        'flex-end',
    gap:               8,
    paddingHorizontal: T.space.lg,
    marginBottom:      T.space.md,
  },
  typingAvatar: {
    width:           30,
    height:          30,
    borderRadius:    15,
    backgroundColor: T.colors.orange,
    alignItems:      'center',
    justifyContent:  'center',
  },
  typingAvatarText: {
    fontSize:   12,
    fontWeight: '700',
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  typingBubble: {
    backgroundColor:       '#1A1A1A',
    borderRadius:          T.radius.md,
    borderBottomLeftRadius: T.radius.xs,
    padding:               T.space.md,
    borderLeftWidth:       3,
    borderLeftColor:       T.colors.orange,
    minWidth:              60,
    alignItems:            'center',
  },

  // Input
  inputRow: {
    flexDirection:     'row',
    alignItems:        'flex-end',
    gap:               T.space.sm,
    paddingHorizontal: T.space.lg,
    paddingTop:        T.space.sm,
    borderTopWidth:    StyleSheet.hairlineWidth,
    borderTopColor:    'rgba(255,255,255,0.06)',
  },
  input: {
    flex:            1,
    backgroundColor: T.colors.surface,
    borderRadius:    T.radius.lg,
    paddingHorizontal: T.space.md,
    paddingVertical: T.space.sm,
    color:           T.colors.white,
    fontFamily:      'Inter_400Regular',
    fontSize:        15,
    maxHeight:       100,
    minHeight:       44,
  },
  sendBtn: {
    width:           44,
    height:          44,
    borderRadius:    T.radius.md,
    alignItems:      'center',
    justifyContent:  'center',
  },
  sendBtnActive:   { backgroundColor: T.colors.pink   },    // pink = interactive action
  sendBtnInactive: { backgroundColor: T.colors.surface },
});
