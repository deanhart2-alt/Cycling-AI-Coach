import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Platform, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { supabase, isSupabaseConfigured, getSiteUrl } from '@/lib/supabase';
import * as Haptics from 'expo-haptics';
import { D } from '@/constants/design';

export default function CreateAccountScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleCreate() {
    if (!isSupabaseConfigured) {
      setError('App is not connected to the backend yet. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to Replit Secrets, then restart the app.');
      return;
    }
    if (!email.trim()) { setError('Please enter your email.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setLoading(true);
    setError('');
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const { error: err } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: getSiteUrl(),
      },
    });
    setLoading(false);
    if (err) {
      if (err.message.includes('already registered') || err.message.includes('already been registered')) {
        setError('An account with this email already exists. Try signing in instead.');
      } else {
        setError(err.message);
      }
    } else {
      setSuccess(true);
    }
  }

  const s = styles(colors, insets);

  if (success) {
    return (
      <View style={[s.root, s.center]}>
        <View style={s.successIconWrap}>
          <Feather name="check-circle" size={36} color={colors.success} />
        </View>
        <Text style={s.successTitle}>Account created!</Text>
        <Text style={s.successSub}>
          Check your inbox and click the confirmation link, then come back to sign in.
        </Text>
        <TouchableOpacity onPress={() => router.replace('/login')} style={s.btn} activeOpacity={0.8}>
          <Text style={s.btnText}>Go to Sign In</Text>
        </TouchableOpacity>
      </View>
    );
  }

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
              placeholder="At least 6 characters"
              placeholderTextColor={colors.mutedForeground}
              value={password}
              onChangeText={t => { setPassword(t); setError(''); }}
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
              onChangeText={t => { setConfirm(t); setError(''); }}
              secureTextEntry
              returnKeyType="done"
              onSubmitEditing={handleCreate}
            />
          </View>

          {!!error && <Text style={s.errorText}>{error}</Text>}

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
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function styles(colors: ReturnType<typeof useColors>, insets: ReturnType<typeof useSafeAreaInsets>) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 32 },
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
      lineHeight: D.bodyLine,
      marginBottom: 36,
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
    link: { alignItems: 'center', paddingVertical: 12 },
    linkText: { color: colors.mutedForeground, fontSize: 14, fontFamily: 'Inter_400Regular' },
    linkHighlight: { color: colors.primary, fontFamily: 'Inter_500Medium' },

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
      marginBottom: 12,
      textAlign: 'center',
    },
    successSub: {
      fontSize: 15,
      color: colors.mutedForeground,
      fontFamily: 'Inter_400Regular',
      textAlign: 'center',
      lineHeight: 24,
      marginBottom: 40,
    },
  });
}
