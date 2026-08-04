import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, Platform, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useApp } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

export default function CreateAccountScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { login } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    if (!email.trim()) { Alert.alert('Missing Email', 'Please enter your email.'); return; }
    if (password.length < 6) { Alert.alert('Weak Password', 'Password must be at least 6 characters.'); return; }
    if (password !== confirm) { Alert.alert('Passwords do not match', 'Please re-enter your password.'); return; }
    setLoading(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await login(email.trim().toLowerCase());
    setLoading(false);
  }

  const s = styles(colors, insets);

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <Text style={s.title}>Create your account</Text>
        <Text style={s.sub}>Next, we'll ask a few questions and build your first training plan around your life.</Text>

        <View style={s.form}>
          <View style={s.field}>
            <Text style={s.label}>Email</Text>
            <TextInput
              style={s.input}
              placeholder="you@example.com"
              placeholderTextColor={colors.mutedForeground}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
            />
          </View>
          <View style={s.field}>
            <Text style={s.label}>Password</Text>
            <TextInput
              style={s.input}
              placeholder="At least 6 characters"
              placeholderTextColor={colors.mutedForeground}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              returnKeyType="next"
            />
          </View>
          <View style={s.field}>
            <Text style={s.label}>Confirm Password</Text>
            <TextInput
              style={s.input}
              placeholder="Re-enter password"
              placeholderTextColor={colors.mutedForeground}
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry
              returnKeyType="done"
              onSubmitEditing={handleCreate}
            />
          </View>

          <TouchableOpacity
            style={[s.btn, loading && s.btnDisabled]}
            onPress={handleCreate}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={s.btnText}>{loading ? 'Creating…' : 'Create Account'}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.back()} style={s.link} activeOpacity={0.7}>
            <Text style={s.linkText}>Already have an account? <Text style={s.linkHighlight}>Sign in</Text></Text>
          </TouchableOpacity>

          <Text style={s.localNote}>Your data stays on this device. No account is created on a server.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: ReturnType<typeof useSafeAreaInsets>) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    scroll: {
      flexGrow: 1,
      paddingHorizontal: 24,
      paddingTop: Platform.OS === 'web' ? 67 : insets.top + 20,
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
      marginBottom: 40,
    },
    form: { gap: 20 },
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
      borderRadius: 10,
      paddingHorizontal: 16,
      paddingVertical: 16,
      fontSize: 16,
      borderWidth: 1,
      borderColor: colors.border,
      fontFamily: 'Inter_400Regular',
    },
    btn: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 18,
      alignItems: 'center',
      marginTop: 6,
    },
    btnDisabled: { opacity: 0.6 },
    btnText: {
      color: colors.primaryForeground,
      fontSize: 16,
      fontWeight: '600' as const,
      fontFamily: 'Inter_600SemiBold',
    },
    link: { alignItems: 'center', paddingVertical: 12 },
    linkText: { color: colors.mutedForeground, fontSize: 14, fontFamily: 'Inter_400Regular' },
    linkHighlight: { color: colors.primary },
    localNote: {
      textAlign: 'center' as const,
      fontSize: 12,
      color: colors.mutedForeground,
      fontFamily: 'Inter_400Regular',
      opacity: 0.6,
      marginTop: 4,
    },
  });
}
