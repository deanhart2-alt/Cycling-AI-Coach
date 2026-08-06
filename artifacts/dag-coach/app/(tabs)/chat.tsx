/**
 * Coach chat screen.
 *
 * Layout architecture (critical for mobile):
 *   Root View (flex: 1)
 *     ├── Header  (onLayout → headerH)  — outside KAV, never lifted by keyboard
 *     └── KeyboardAvoidingView (flex: 1, behavior='padding', offset=headerH)
 *           ├── FlatList (flex:1, paddingBottom=composerH so last msg clears composer)
 *           └── Composer (onLayout → composerH)
 *
 * Composer bottom padding:
 *   Keyboard CLOSED → useBottomTabBarHeight() + 8   (real rendered tab bar height, incl. insets)
 *   Keyboard OPEN   → insets.bottom + 4             (keyboard already above tab bar)
 *
 * Uses react-native-keyboard-controller's KeyboardAvoidingView for reliable
 * cross-platform behaviour — it uses native keyboard animation frames rather
 * than Android's windowSoftInputMode resize hack, preventing double-adjustment.
 *
 * Colours (no red / crimson / maroon anywhere):
 *   Coach avatar  → T.colors.gradient  (#FF008C → #FF7A00 → #FFD400)
 *   Coach bubble  → #111111 surface + T.colors.orange left-accent bar
 *   User bubble   → T.colors.orange  (#FF7A00) — orange is unambiguously brand
 *   Send (active) → T.colors.gradient
 *   Send (idle)   → #1A1A1A
 *   Input field   → #111111 bg + T.colors.orange border
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  Platform, StyleSheet, ActivityIndicator, Keyboard,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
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

// (TAB_BODY_HEIGHT removed — we use useBottomTabBarHeight() at runtime instead);

// ── Hook: real keyboard height, cross-platform ────────────────────────────────

function useKeyboardHeight(): number {
  const [kbH, setKbH] = useState(0);
  useEffect(() => {
    // 'Will' events on iOS give the height before animation so the UI moves in sync.
    // 'Did' events on Android fire after the keyboard is fully shown.
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s1 = Keyboard.addListener(showEvent, e => setKbH(e.endCoordinates.height));
    const s2 = Keyboard.addListener(hideEvent, () => setKbH(0));
    // Web: keyboard events don't fire, kbH stays 0 (correct — browser handles scroll)
    return () => { s1.remove(); s2.remove(); };
  }, []);
  return kbH;
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function ChatScreen() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
  });
  const insets = useSafeAreaInsets();
  const { chatMessages: messages, sendMessage, isLoading } = useApp();

  // Actual rendered tab bar height including safe-area inset — works on all platforms/sizes.
  // This is the source of truth; hardcoded TAB_BODY_HEIGHT was wrong (especially on web).
  const tabBarHeight = useBottomTabBarHeight();

  const [text, setText]   = useState('');
  const listRef           = useRef<FlatList<ChatMessage>>(null);
  const inputRef          = useRef<TextInput>(null);

  // Layout measurements — used to set KAV offset and list padding dynamically
  const [headerH,   setHeaderH]   = useState(0);   // header height for KAV offset
  const [composerH, setComposerH] = useState(80);  // composer height for list padding

  // Real keyboard height — 0 when hidden, > 0 when visible
  const kbHeight = useKeyboardHeight();
  const kbOpen   = kbHeight > 0;

  // Bottom padding on the composer view:
  //   • Keyboard CLOSED: tabBarHeight + 8   → useBottomTabBarHeight already includes insets
  //   • Keyboard OPEN:   insets.bottom + 4  → keyboard sits above tab bar, no extra gap needed
  const composerPaddingBottom = kbOpen
    ? insets.bottom + 4
    : tabBarHeight + 8;

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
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
    // Root: plain View so the header is never lifted by the keyboard
    <View style={[s.root, { backgroundColor: T.colors.background }]}>

      {/* ── Header — always visible, unaffected by keyboard ─────────────── */}
      <View
        style={[s.header, { paddingTop: insets.top + 12 }]}
        onLayout={e => setHeaderH(e.nativeEvent.layout.height)}
      >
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
          <StatusBadge label="Your Coach" />
        </View>
      </View>

      {/* ── KAV: messages + composer only ───────────────────────────────── */}
      {/*
        behavior='padding': KAV adds paddingBottom equal to keyboard height,
        pushing content (list + composer) up as a unit.

        keyboardVerticalOffset=headerH: tells KAV how far its top sits from
        the screen top, so it calculates the correct padding amount.

        react-native-keyboard-controller's KAV uses native keyboard animation
        frames on both iOS and Android, avoiding the Android adjustResize
        double-adjustment issue seen with the built-in KAV + behavior='height'.
      */}
      <KeyboardAvoidingView
        style={s.kavFill}
        behavior="padding"
        keyboardVerticalOffset={headerH}
      >

        {/* ── Message area ─────────────────────────────────────────────── */}
        {messages.length === 0 ? (

          /* Empty state — centred, fills KAV above composer */
          <View style={s.empty}>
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

          /* Message list
             paddingBottom = composerH ensures the last message is never hidden
             behind the composer bar, even at the very bottom of the scroll.  */
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={m => m.id}
            style={s.listFill}
            contentContainerStyle={[s.listContent, { paddingBottom: composerH }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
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
                  {/* Typing bubble — orange accent bar, no pink/red */}
                  <View style={s.typingBubble}>
                    <View style={s.typingAccent} />
                    <View style={s.typingContent}>
                      <ActivityIndicator size="small" color={T.colors.orange} />
                    </View>
                  </View>
                </View>
              ) : null
            }
          />

        )}

        {/* ── Composer — anchored to bottom of KAV ─────────────────────── */}
        {/*
          onLayout captures the full composer height (including paddingBottom)
          so the list can reserve exactly that much space at its bottom.
          paddingBottom switches between tab-bar clearance and safe-area-only
          depending on whether the keyboard is currently open.
        */}
        <View
          style={[s.composer, { paddingBottom: composerPaddingBottom }]}
          onLayout={e => setComposerH(e.nativeEvent.layout.height)}
        >
          {/* Thin separator line above composer */}
          <View style={s.composerSep} />

          <View style={s.composerInner}>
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

            {/* Send — gradient when text present, dark when empty */}
            <TouchableOpacity
              style={s.sendOuter}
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
                  style={s.sendInner}
                >
                  <Feather name="send" size={16} color={T.colors.white} />
                </LinearGradient>
              ) : (
                <View style={[s.sendInner, s.sendIdle]}>
                  <Feather name="send" size={16} color={T.colors.textDim} />
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

      </KeyboardAvoidingView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root:    { flex: 1 },
  kavFill: { flex: 1 },

  // ── Header ─────────────────────────────────────────────────────────────────
  header: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               T.space.md,
    paddingHorizontal: T.space.lg,
    paddingBottom:     T.space.md,
    backgroundColor:   T.colors.background,
  },
  headerAvatar: {
    width:          40,
    height:         40,
    borderRadius:   20,
    alignItems:     'center',
    justifyContent: 'center',
    flexShrink:     0,
  },
  headerAvatarText: {
    fontSize:   15,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  headerInfo: { gap: 2 },
  headerName: {
    fontSize:   15,
    fontWeight: '600' as const,
    fontFamily: 'Inter_600SemiBold',
    color:      T.colors.white,
    lineHeight: 18,
  },

  // ── Empty state ─────────────────────────────────────────────────────────────
  empty: {
    flex:              1,
    alignItems:        'center',
    justifyContent:    'center',
    gap:               T.space.md,
    paddingHorizontal: 40,
  },
  emptyAvatar: {
    width:          64,
    height:         64,
    borderRadius:   32,
    alignItems:     'center',
    justifyContent: 'center',
    marginBottom:   T.space.xs,
  },
  emptyAvatarText: {
    fontSize:   24,
    fontWeight: '700' as const,
    fontFamily: 'Inter_700Bold',
    color:      T.colors.white,
  },
  emptyTitle: {
    fontSize:   18,
    fontWeight: '600' as const,
    fontFamily: 'Inter_600SemiBold',
    color:      T.colors.white,
    textAlign:  'center',
  },
  emptySub: {
    fontSize:   14,
    fontFamily: 'Inter_400Regular',
    color:      T.colors.textMuted,
    textAlign:  'center',
    lineHeight: 20,
  },

  // ── Message list ────────────────────────────────────────────────────────────
  listFill: { flex: 1 },
  listContent: {
    paddingTop: 12,
    // paddingBottom is set dynamically to composerH (measured via onLayout)
    // so the last message is always fully visible above the composer bar.
  },

  // ── Typing indicator — orange accent, no pink/reddish gradient ─────────────
  typingRow: {
    flexDirection:     'row',
    alignItems:        'flex-end',
    gap:               T.space.sm,
    paddingHorizontal: T.space.lg,
    marginBottom:      6,
  },
  typingAvatar: {
    width:          28,
    height:         28,
    borderRadius:   14,
    alignItems:     'center',
    justifyContent: 'center',
    flexShrink:     0,
  },
  typingAvatarText: {
    fontSize:   11,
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
    minWidth:               56,
  },
  // Solid orange accent bar — no pink gradient stop that could read as red
  typingAccent: {
    width:           4,
    backgroundColor: T.colors.orange,   // #FF7A00 — unambiguously orange
  },
  typingContent: {
    flex:           1,
    padding:        T.space.md,
    alignItems:     'center',
    justifyContent: 'center',
  },

  // ── Composer ────────────────────────────────────────────────────────────────
  composer: {
    backgroundColor: T.colors.background,
    // paddingBottom is set dynamically in JSX (composerPaddingBottom)
  },
  // Hairline separator above composer so it reads as a fixed bar
  composerSep: {
    height:          StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginBottom:    8,
  },
  composerInner: {
    flexDirection:     'row',
    alignItems:        'flex-end',
    gap:               8,
    paddingHorizontal: T.space.lg,
    // No paddingBottom here — handled by parent composer view
  },

  // Charcoal input field with orange border — #111111 background, T.colors.orange border
  input: {
    flex:              1,
    backgroundColor:   '#111111',         // charcoal — #111111
    borderRadius:      T.radius.md,
    borderWidth:       1.5,
    borderColor:       T.colors.orange,   // T.colors.orange = #FF7A00
    paddingHorizontal: 14,
    paddingVertical:   10,
    color:             T.colors.white,
    fontFamily:        'Inter_400Regular',
    fontSize:          15,
    maxHeight:         100,
    minHeight:         44,
    lineHeight:        20,
  },

  // Send button — 44×44 tap target, overflow:hidden for gradient clipping
  sendOuter: {
    width:        44,
    height:       44,
    borderRadius: T.radius.md,
    overflow:     'hidden',
    flexShrink:   0,
  },
  sendInner: {
    width:          44,
    height:         44,
    alignItems:     'center',
    justifyContent: 'center',
  },
  sendIdle: {
    backgroundColor: '#1A1A1A',
  },
});
