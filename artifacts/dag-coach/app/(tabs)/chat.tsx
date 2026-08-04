import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput,
  TouchableOpacity, Platform, ActivityIndicator,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp, ChatMessage } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

const WELCOME: ChatMessage = {
  id: 'welcome',
  role: 'coach',
  content: "Hi — I'm your DAG Coach. Talk to me about training, how your legs are feeling, or anything else that's on your mind. I'm always here.",
  timestamp: 0,
};

function formatTime(ts: number): string {
  if (ts === 0) return '';
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function ChatScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { chatMessages, sendMessage, profile } = useApp();
  const [text, setText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const listRef = useRef<FlatList>(null);

  const allMessages: ChatMessage[] = [WELCOME, ...chatMessages];
  const reversed = [...allMessages].reverse();

  const prevLenRef = useRef(chatMessages.length);
  useEffect(() => {
    if (chatMessages.length > prevLenRef.current) {
      const last = chatMessages[chatMessages.length - 1];
      if (last?.role === 'coach') setIsTyping(false);
    }
    prevLenRef.current = chatMessages.length;
  }, [chatMessages]);

  async function handleSend() {
    const msg = text.trim();
    if (!msg) return;
    setText('');
    setIsTyping(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await sendMessage(msg);
  }

  const s = makeStyles(c, insets);

  function renderMessage({ item }: { item: ChatMessage }) {
    const isCoach = item.role === 'coach';
    return (
      <View style={[s.msgRow, isCoach ? s.msgRowCoach : s.msgRowUser]}>
        {isCoach && (
          <View style={s.avatar}>
            <Text style={s.avatarText}>D</Text>
          </View>
        )}
        <View style={[s.bubble, isCoach ? s.bubbleCoach : s.bubbleUser]}>
          <Text style={[s.bubbleText, isCoach ? s.bubbleTextCoach : s.bubbleTextUser]}>
            {item.content}
          </Text>
          {item.timestamp > 0 && (
            <Text style={[s.timestamp, !isCoach && s.timestampUser]}>{formatTime(item.timestamp)}</Text>
          )}
        </View>
      </View>
    );
  }

  const TypingIndicator = () => (
    <View style={[s.msgRow, s.msgRowCoach]}>
      <View style={s.avatar}>
        <Text style={s.avatarText}>D</Text>
      </View>
      <View style={[s.bubble, s.bubbleCoach, s.typingBubble]}>
        <ActivityIndicator size="small" color={c.mutedForeground} />
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View style={[s.header, { paddingTop: Platform.OS === 'web' ? 67 : insets.top + 10 }]}>
        <View style={s.headerLeft}>
          <View style={s.headerAvatar}>
            <Text style={s.headerAvatarText}>D</Text>
          </View>
          <View>
            <Text style={s.headerTitle}>DAG Coach</Text>
            <Text style={s.headerSub}>Your cycling coach</Text>
          </View>
        </View>
        <View style={s.onlineDot} />
      </View>

      {/* Messages */}
      <FlatList
        ref={listRef}
        data={reversed}
        keyExtractor={item => item.id}
        renderItem={renderMessage}
        inverted
        contentContainerStyle={s.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={isTyping ? <TypingIndicator /> : null}
      />

      {/* Input */}
      <View style={[s.inputBar, { paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 8 }]}>
        <TextInput
          style={s.input}
          placeholder={`Ask your coach, ${profile?.name?.split(' ')[0] ?? 'rider'}…`}
          placeholderTextColor={c.mutedForeground}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={500}
          returnKeyType="send"
          onSubmitEditing={handleSend}
          blurOnSubmit={false}
        />
        <TouchableOpacity
          style={[s.sendBtn, !text.trim() && s.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!text.trim()}
          activeOpacity={0.7}
        >
          <Feather name="send" size={18} color={text.trim() ? '#FFFFFF' : c.mutedForeground} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

function makeStyles(c: any, insets: any) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: c.background },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 20, paddingBottom: 16,
      borderBottomWidth: 1, borderBottomColor: c.border,
      backgroundColor: c.background,
    },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    headerAvatar: {
      width: 40, height: 40, borderRadius: 20,
      backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center',
    },
    headerAvatarText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' as const, fontFamily: 'Inter_700Bold' },
    headerTitle: { fontSize: 15, fontWeight: '600' as const, color: c.foreground, fontFamily: 'Inter_600SemiBold' },
    headerSub: { fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_400Regular' },
    onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.success },
    listContent: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 12,
    },
    msgRow: {
      flexDirection: 'row',
      marginVertical: 6,
      alignItems: 'flex-end',
    },
    msgRowCoach: { justifyContent: 'flex-start' },
    msgRowUser: { justifyContent: 'flex-end' },
    avatar: {
      width: 28, height: 28, borderRadius: 14,
      backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center',
      marginRight: 8, marginBottom: 2,
    },
    avatarText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' as const, fontFamily: 'Inter_700Bold' },
    bubble: {
      maxWidth: '80%',
      borderRadius: 18,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    bubbleCoach: {
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.border,
      borderBottomLeftRadius: 4,
    },
    bubbleUser: {
      backgroundColor: c.primary,
      borderBottomRightRadius: 4,
    },
    typingBubble: { paddingVertical: 12, paddingHorizontal: 18 },
    bubbleText: { fontSize: 14, lineHeight: 20, fontFamily: 'Inter_400Regular' },
    bubbleTextCoach: { color: c.foreground },
    bubbleTextUser: { color: '#FFFFFF' },
    timestamp: { fontSize: 10, color: c.mutedForeground, marginTop: 4, fontFamily: 'Inter_400Regular' },
    timestampUser: { textAlign: 'right' as const, color: 'rgba(255,255,255,0.6)' },
    inputBar: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      paddingHorizontal: 16,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: c.border,
      backgroundColor: c.background,
      gap: 10,
    },
    input: {
      flex: 1,
      backgroundColor: c.card,
      borderRadius: 22,
      paddingHorizontal: 16,
      paddingTop: 10,
      paddingBottom: 10,
      color: c.foreground,
      fontSize: 15,
      maxHeight: 100,
      borderWidth: 1,
      borderColor: c.border,
      fontFamily: 'Inter_400Regular',
    },
    sendBtn: {
      width: 42, height: 42, borderRadius: 21,
      backgroundColor: c.primary,
      alignItems: 'center', justifyContent: 'center',
    },
    sendBtnDisabled: { backgroundColor: c.secondary },
  });
}
