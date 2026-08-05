import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput,
  TouchableOpacity, Platform, ActivityIndicator, Keyboard,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useApp, ChatMessage } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';
import { D } from '@/constants/design';

// Brand colour roles:
//  Rider bubbles → c.primary  (#FF2D8A — pink)
//  Coach bubbles → orange left-accent on elevated charcoal
//  Coach avatar  → c.accent   (#FF5A00 — orange)
//  Online / send → c.success  (#30D158 — green)

const WELCOME: ChatMessage = {
  id: 'welcome',
  role: 'coach',
  content: "Hi — I'm your DAG Coach. Talk to me about training, how your legs are feeling, or anything else that's on your mind. I'm always here.",
  timestamp: 0,
};

const TAB_BAR_BASE = Platform.select({ web: 84, default: 49 }) ?? 49;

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

  const scrollToLatest = (animated = true) => {
    listRef.current?.scrollToOffset({ offset: 0, animated });
  };

  useEffect(() => {
    const willShow = Keyboard.addListener('keyboardWillShow', () => scrollToLatest(true));
    const didShow  = Keyboard.addListener('keyboardDidShow',  () => scrollToLatest(true));
    return () => { willShow.remove(); didShow.remove(); };
  }, []);

  const prevLenRef = useRef(chatMessages.length);
  useEffect(() => {
    if (chatMessages.length !== prevLenRef.current) {
      const last = chatMessages[chatMessages.length - 1];
      if (last?.role === 'coach') setIsTyping(false);
      scrollToLatest(true);
    }
    prevLenRef.current = chatMessages.length;
  }, [chatMessages]);

  async function handleSend() {
    const msg = text.trim();
    if (!msg) return;
    setText('');
    setIsTyping(true);
    scrollToLatest(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await sendMessage(msg);
  }

  const inputBarBottom =
    TAB_BAR_BASE + (Platform.OS !== 'web' ? insets.bottom : 0) + 8;

  const s = makeStyles(c, insets);

  function renderMessage({ item }: { item: ChatMessage }) {
    const isCoach = item.role === 'coach';
    return (
      <View style={[s.msgRow, isCoach ? s.msgRowCoach : s.msgRowUser]}>
        {isCoach && (
          <View style={s.coachAvatar}>
            <Text style={s.coachAvatarText}>D</Text>
          </View>
        )}
        <View style={[s.bubble, isCoach ? s.bubbleCoach : s.bubbleUser]}>
          <Text style={[s.bubbleText, isCoach ? s.bubbleTextCoach : s.bubbleTextUser]}>
            {item.content}
          </Text>
          {item.timestamp > 0 && (
            <Text style={[s.timestamp, !isCoach && s.timestampUser]}>
              {formatTime(item.timestamp)}
            </Text>
          )}
        </View>
      </View>
    );
  }

  const TypingIndicator = () => (
    <View style={[s.msgRow, s.msgRowCoach]}>
      <View style={s.coachAvatar}>
        <Text style={s.coachAvatarText}>D</Text>
      </View>
      <View style={[s.bubble, s.bubbleCoach, s.typingBubble]}>
        <ActivityIndicator size="small" color={c.accent} />
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === 'android' ? 'height' : 'padding'}
      keyboardVerticalOffset={0}
    >
      {/* ── Header ── */}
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
        <View style={s.onlineIndicator}>
          <View style={s.onlineDot} />
          <Text style={s.onlineText}>Online</Text>
        </View>
      </View>

      {/* ── Messages ── */}
      <FlatList
        ref={listRef}
        data={reversed}
        keyExtractor={item => item.id}
        renderItem={renderMessage}
        inverted
        contentContainerStyle={s.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none"
        ListHeaderComponent={isTyping ? <TypingIndicator /> : null}
      />

      {/* ── Input bar ── */}
      <View style={[s.inputBar, { paddingBottom: inputBarBottom }]}>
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
          style={[s.sendBtn, text.trim() ? s.sendBtnActive : s.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!text.trim()}
          activeOpacity={0.75}
        >
          <Feather name="send" size={17} color={text.trim() ? '#FFFFFF' : c.mutedForeground} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

function makeStyles(c: any, insets: any) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: c.background },

    // ── Header ────────────────────────────────────────────────────────────
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 20, paddingBottom: 14,
      borderBottomWidth: 1, borderBottomColor: c.border,
      backgroundColor: c.card,              // slightly elevated from bg
    },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    headerAvatar: {
      width: 42, height: 42, borderRadius: 21,
      backgroundColor: c.accent,            // orange — coach colour
      alignItems: 'center', justifyContent: 'center',
      borderWidth: 2, borderColor: c.accent + '60',
    },
    headerAvatarText: {
      color: '#FFFFFF', fontSize: 17, fontWeight: '700' as const, fontFamily: 'Inter_700Bold',
    },
    headerTitle: {
      fontSize: 15, fontWeight: '700' as const, color: c.foreground, fontFamily: 'Inter_700Bold',
    },
    headerSub: { fontSize: 12, color: c.mutedForeground, fontFamily: 'Inter_400Regular' },
    onlineIndicator: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.success },
    onlineText: { fontSize: 12, color: c.success, fontFamily: 'Inter_500Medium' },

    // ── Message list ──────────────────────────────────────────────────────
    listContent: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 12,
    },
    msgRow: {
      flexDirection: 'row',
      marginVertical: 5,
      alignItems: 'flex-end',
    },
    msgRowCoach: { justifyContent: 'flex-start' },
    msgRowUser:  { justifyContent: 'flex-end'   },

    // Coach avatar (inline) — orange
    coachAvatar: {
      width: 30, height: 30, borderRadius: 15,
      backgroundColor: c.accent,
      alignItems: 'center', justifyContent: 'center',
      marginRight: 8, marginBottom: 2,
    },
    coachAvatarText: {
      color: '#FFFFFF', fontSize: 13, fontWeight: '700' as const, fontFamily: 'Inter_700Bold',
    },

    // Bubbles
    bubble: {
      maxWidth: '78%',
      borderRadius: 18,
      paddingHorizontal: 14,
      paddingVertical: 11,
    },
    bubbleCoach: {
      backgroundColor: c.secondary,        // elevated charcoal
      borderWidth: 1,
      borderColor: c.border,
      borderLeftWidth: 3,
      borderLeftColor: c.accent,           // orange left-accent bar
      borderBottomLeftRadius: 4,
      borderTopLeftRadius: 14,
    },
    bubbleUser: {
      backgroundColor: c.primary,          // pink — rider colour
      borderBottomRightRadius: 4,
    },
    typingBubble: { paddingVertical: 14, paddingHorizontal: 18 },
    bubbleText: { fontSize: 14, lineHeight: 21, fontFamily: 'Inter_400Regular' },
    bubbleTextCoach: { color: c.foreground },
    bubbleTextUser:  { color: '#FFFFFF' },
    timestamp: {
      fontSize: 10, color: c.mutedForeground, marginTop: 5, fontFamily: 'Inter_400Regular',
    },
    timestampUser: { textAlign: 'right' as const, color: 'rgba(255,255,255,0.55)' },

    // ── Input bar ─────────────────────────────────────────────────────────
    inputBar: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      paddingHorizontal: 16,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: c.border,
      backgroundColor: c.card,            // elevated charcoal above bg
      gap: 10,
    },
    input: {
      flex: 1,
      backgroundColor: c.secondary,
      borderRadius: D.radius.xl,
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
      alignItems: 'center', justifyContent: 'center',
    },
    sendBtnActive:   { backgroundColor: c.primary },  // pink when ready
    sendBtnDisabled: { backgroundColor: c.secondary },
  });
}
