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

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { login } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim()) { Alert.alert('Missing Email', 'Please enter your email.'); return; }
    if (!password.trim()) { Alert.alert('Missing Password', 'Please enter your password.'); return; }
    setLoading(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await login(email.trim().toLowerCase());
    setLoading(false);
  }

  const s = styles(colors, insets);

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.header}>
          <Text style={s.logo}>DAG</Text>
          <Text style={s.logoSub}>COACH</Text>
          <Text style={s.tagline}>Your AI Cycling Coach</Text>
        </View>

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
              placeholder="••••••••"
              placeholderTextColor={colors.mutedForeground}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />
          </View>

          <TouchableOpacity
            style={[s.btn, loading && s.btnDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={s.btnText}>{loading ? 'Signing in…' : 'Sign In'}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push('/create-account')} style={s.link} activeOpacity={0.7}>
            <Text style={s.linkText}>New rider? <Text style={s.linkHighlight}>Create an account</Text></Text>
          </TouchableOpacity>

          <Text style={s.localNote}>Your data stays on this device.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: ReturnType<typeof useSafeAreaInsets>) {
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scroll: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingHorizontal: 24,
      paddingTop: Platform.OS === 'web' ? 67 : insets.top + 20,
      paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 20,
    },
    header: {
      alignItems: 'center',
      marginBottom: 52,
    },
    logo: {
      fontSize: 52,
      fontWeight: '700' as const,
      color: colors.primary,
      letterSpacing: 10,
      fontFamily: 'Inter_700Bold',
    },
    logoSub: {
      fontSize: 14,
      fontWeight: '600' as const,
      color: colors.mutedForeground,
      letterSpacing: 6,
      marginTop: -4,
      fontFamily: 'Inter_600SemiBold',
    },
    tagline: {
      fontSize: 14,
      color: colors.mutedForeground,
      marginTop: 14,
      fontFamily: 'Inter_400Regular',
    },
    form: {
      gap: 14,
    },
    field: {
      gap: 6,
    },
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
      paddingVertical: 14,
      fontSize: 16,
      borderWidth: 1,
      borderColor: colors.border,
      fontFamily: 'Inter_400Regular',
    },
    btn: {
      backgroundColor: colors.primary,
      borderRadius: 10,
      paddingVertical: 16,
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
    link: {
      alignItems: 'center',
      paddingVertical: 12,
    },
    linkText: {
      color: colors.mutedForeground,
      fontSize: 14,
      fontFamily: 'Inter_400Regular',
    },
    linkHighlight: {
      color: colors.primary,
    },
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
