/**
 * Sign In screen — email + password form.
 *
 * Reached from the Welcome screen via "Sign In".
 * Stack navigator provides the back button automatically.
 */
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Platform, KeyboardAvoidingView, ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  useFonts,
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
} from '@expo-google-fonts/inter';
import * as Haptics from 'expo-haptics';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { T } from '@/constants/theme';
import { D } from '@/constants/design';

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [fontsLoaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
  });

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  async function handleLogin() {
    if (!isSupabaseConfigured) {
      setError('App is not connected yet. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to Replit Secrets, then restart.');
      return;
    }
    if (!email.trim())    { setError('Please enter your email.'); return; }
    if (!password.trim()) { setError('Please enter your password.'); return; }

    setLoading(true);
    setError('');
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const { error: err } = await supabase.auth.signInWithPassword({
      email:    email.trim().toLowerCase(),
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

  if (!fontsLoaded) return null;

  return (
    <KeyboardAvoidingView
      style={s.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + T.space.xl }]}
        keyboardShouldPersistTaps="handled"
      >

        <Text style={s.title}>Welcome back.</Text>
        <Text style={s.subtitle}>Sign in to continue your training.</Text>

        <View style={s.form}>
          <View style={s.field}>
            <Text style={s.label}>Email</Text>
            <TextInput
              style={s.input}
              placeholder="you@example.com"
              placeholderTextColor={T.colors.textDim}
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
              placeholderTextColor={T.colors.textDim}
              value={password}
              onChangeText={t => { setPassword(t); setError(''); }}
              secureTextEntry
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />
          </View>

          {!!error && <Text style={s.errorText}>{error}</Text>}

          {/* Gradient Sign In button */}
          <TouchableOpacity
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
            style={[s.primaryWrap, loading && s.btnDisabled]}
          >
            <LinearGradient
              colors={T.colors.gradient as [string, string, ...string[]]}
              locations={T.colors.gradientLocations}
              start={T.colors.gradientStart}
              end={T.colors.gradientEnd}
              style={s.primaryBtn}
            >
              {loading
                ? <ActivityIndicator color={T.colors.white} />
                : <Text style={s.primaryText}>Sign In</Text>
              }
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/forgot-password')}
            style={s.link}
            activeOpacity={0.7}
          >
            <Text style={s.linkText}>
              Forgot password?{'  '}
              <Text style={s.linkHighlight}>Reset it</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: {
    flex:            1,
    backgroundColor: T.colors.background,
  },
  scroll: {
    flexGrow:          1,
    paddingHorizontal: T.space.lg,
    paddingTop:        T.space.xl,
  },

  title: {
    fontSize:   28,
    fontFamily: 'Inter_700Bold',
    fontWeight: '700' as const,
    color:      T.colors.white,
    lineHeight: 36,
  },
  subtitle: {
    fontSize:     14,
    fontFamily:   'Inter_400Regular',
    color:        T.colors.textMuted,
    marginTop:    T.space.xs,
    marginBottom: T.space.xl,
    lineHeight:   20,
  },

  form:  { gap: T.space.md },
  field: { gap: T.space.sm },

  label: {
    fontSize:   13,
    fontFamily: 'Inter_500Medium',
    fontWeight: '500' as const,
    color:      T.colors.textMuted,
  },
  input: {
    backgroundColor:   T.colors.surface,
    color:             T.colors.white,
    borderRadius:      D.radius.sm,
    paddingHorizontal: T.space.md,
    paddingVertical:   T.space.md,
    fontSize:          16,
    fontFamily:        'Inter_400Regular',
  },

  errorText: {
    color:      T.colors.pink,
    fontSize:   13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 20,
  },

  primaryWrap: {
    marginTop:     T.space.sm,
    borderRadius:  T.radius.xl,
    shadowColor:   T.colors.pink,
    shadowOffset:  { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius:  16,
    elevation:     8,
  },
  btnDisabled: { opacity: 0.5 },
  primaryBtn: {
    borderRadius:   T.radius.xl,
    height:         60,
    alignItems:     'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontSize:      16,
    fontFamily:    'Inter_600SemiBold',
    fontWeight:    '600' as const,
    color:         T.colors.white,
    letterSpacing: 0.2,
  },

  link: {
    alignItems:    'center',
    paddingVertical: T.space.sm,
  },
  linkText: {
    color:      T.colors.textMuted,
    fontSize:   14,
    fontFamily: 'Inter_400Regular',
  },
  linkHighlight: {
    color:      T.colors.orange,
    fontFamily: 'Inter_500Medium',
  },
});
