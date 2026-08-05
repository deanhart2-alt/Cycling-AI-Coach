import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Platform, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useApp } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';
import { D } from '@/constants/design';

export default function SetPasswordScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { clearPasswordRecovery } = useApp();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function handleSetPassword() {
    if (!isSupabaseConfigured) {
      setError('Backend not configured.');
      return;
    }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }

    setLoading(true);
    setError('');
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const { error: err } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (err) {
      setError(err.message);
    } else {
      setDone(true);
      clearPasswordRecovery();
      setTimeout(() => router.replace('/login'), 2000);
    }
  }

  const s = styles(colors, insets);

  if (done) {
    return (
      <View style={[s.root, s.center]}>
        <View style={s.successIconWrap}>
          <Feather name="check" size={36} color={colors.success} />
        </View>
        <Text style={s.successTitle}>Password updated!</Text>
        <Text style={s.successSub}>Taking you back to sign in…</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <Text style={s.title}>Set a new password</Text>
        <Text style={s.sub}>Choose a password you haven't used before.</Text>

        <View style={s.form}>
          <View style={s.field}>
            <Text style={s.label}>New password</Text>
            <TextInput
              style={s.input}
              placeholder="At least 6 characters"
              placeholderTextColor={colors.mutedForeground}
              value={password}
              onChangeText={t => { setPassword(t); setError(''); }}
              secureTextEntry
              autoFocus
              returnKeyType="next"
            />
          </View>
          <View style={s.field}>
            <Text style={s.label}>Confirm new password</Text>
            <TextInput
              style={s.input}
              placeholder="Re-enter password"
              placeholderTextColor={colors.mutedForeground}
              value={confirm}
              onChangeText={t => { setConfirm(t); setError(''); }}
              secureTextEntry
              returnKeyType="done"
              onSubmitEditing={handleSetPassword}
            />
          </View>

          {!!error && <Text style={s.errorText}>{error}</Text>}

          <TouchableOpacity
            style={[s.btn, loading && s.btnDisabled]}
            onPress={handleSetPassword}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={s.btnText}>{loading ? 'Saving…' : 'Save Password'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: ReturnType<typeof useSafeAreaInsets>) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
    scroll: {
      flexGrow: 1,
      paddingHorizontal: 24,
      paddingTop: Platform.OS === 'web' ? 80 : insets.top + 40,
      paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 20,
    },
    title: {
      fontSize: 26,
      fontWeight: '700' as const,
      color: colors.foreground,
      fontFamily: 'Inter_700Bold',
      marginBottom: 6,
    },
    sub: {
      fontSize: 14,
      color: colors.mutedForeground,
      fontFamily: 'Inter_400Regular',
      marginBottom: 36,
      lineHeight: D.bodyLine,
    },
    form: { gap: 18 },
    field: { gap: 8 },
    label: {
      fontSize: 13,
      fontWeight: '500' as const,
      color: colors.mutedForeground,
      fontFamily: 'Inter_500Medium',
    },
    input: {
      backgroundColor: colors.card,
      color: colors.foreground,
      borderRadius: D.radius.md,
      paddingHorizontal: 16,
      paddingVertical: 16,
      fontSize: 16,
      borderWidth: 1,
      borderColor: colors.border,
      fontFamily: 'Inter_400Regular',
    },
    errorText: {
      color: colors.destructive,
      fontSize: 13,
      fontFamily: 'Inter_400Regular',
      lineHeight: D.bodyLine,
      marginTop: -4,
    },
    btn: {
      backgroundColor: colors.primary,
      borderRadius: D.radius.lg,
      paddingVertical: 18,
      alignItems: 'center',
      marginTop: 4,
    },
    btnDisabled: { opacity: 0.6 },
    btnText: {
      color: colors.primaryForeground,
      fontSize: 16,
      fontWeight: '600' as const,
      fontFamily: 'Inter_600SemiBold',
    },

    // Success state
    successIconWrap: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: colors.success + '18',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 24,
    },
    successTitle: {
      fontSize: 22,
      fontWeight: '700' as const,
      color: colors.foreground,
      fontFamily: 'Inter_700Bold',
      marginBottom: 10,
      textAlign: 'center',
    },
    successSub: {
      fontSize: 15,
      color: colors.mutedForeground,
      fontFamily: 'Inter_400Regular',
      textAlign: 'center',
      lineHeight: D.bodyLine,
    },
  });
}
