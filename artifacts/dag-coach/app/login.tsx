import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Platform, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import * as Haptics from 'expo-haptics';
import { D } from '@/constants/design';

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin() {
    if (!isSupabaseConfigured) {
      setError('App is not connected to the backend yet. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to Replit Secrets, then restart the app.');
      return;
    }
    if (!email.trim()) { setError('Please enter your email.'); return; }
    if (!password.trim()) { setError('Please enter your password.'); return; }
    setLoading(true);
    setError('');
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setLoading(false);
    if (err) {
      if (err.message.includes('Invalid login credentials') || err.message.includes('invalid_credentials')) {
        setError('Email or password is incorrect.');
      } else if (err.message.includes('Email not confirmed')) {
        setError('Please confirm your email before signing in.');
      } else {
        setError(err.message);
      }
    }
    // On success, onAuthStateChange in AppProvider handles navigation via AuthGate.
  }

  const s = styles(colors, insets);

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.header}>
          <Text style={s.logo}>DAG</Text>
          <Text style={s.logoSub}>COACH</Text>
          <Text style={s.tagline}>Your cycling coach</Text>
        </View>

        <View style={s.form}>
          <View style={s.field}>
            <Text style={s.label}>Email</Text>
            <TextInput
              style={s.input}
              placeholder="you@example.com"
              placeholderTextColor={colors.mutedForeground}
              value={email}
              onChangeText={t => { setEmail(t); setError(''); }}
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
              onChangeText={t => { setPassword(t); setError(''); }}
              secureTextEntry
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />
          </View>

          {!!error && <Text style={s.errorText}>{error}</Text>}

          <TouchableOpacity
            style={[s.btn, loading && s.btnDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={s.btnText}>{loading ? 'Signing in…' : 'Sign In'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/forgot-password')}
            style={s.link}
            activeOpacity={0.7}
          >
            <Text style={s.linkText}>Forgot password? <Text style={s.linkHighlight}>Reset it</Text></Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push('/create-account')} style={s.link} activeOpacity={0.7}>
            <Text style={s.linkText}>New rider? <Text style={s.linkHighlight}>Create an account</Text></Text>
          </TouchableOpacity>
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
      marginBottom: 56,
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
      lineHeight: D.bodyLine,
    },
    form: {
      gap: 18,
    },
    field: {
      gap: 8,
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
    link: {
      alignItems: 'center',
      paddingVertical: 8,
    },
    linkText: {
      color: colors.mutedForeground,
      fontSize: 14,
      fontFamily: 'Inter_400Regular',
    },
    linkHighlight: {
      color: colors.primary,
      fontFamily: 'Inter_500Medium',
    },
  });
}
