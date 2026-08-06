/**
 * Welcome screen — the first impression of DAG Coach.
 *
 * Layout:
 *   Upper third  — official DAG Coach logo (hero)
 *   Middle       — tagline + main message
 *   Lower third  — gradient Sign In + dark Create Account
 *
 * Animations: staggered fade-in driven by a single master Animated.Value.
 * No decorative shapes, no background graphics — the logo dominates.
 */
import React, { useEffect, useRef } from 'react';
import {
  View, Text, Image, TouchableOpacity, StyleSheet,
  Animated, Easing, Linking, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  useFonts,
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
} from '@expo-google-fonts/inter';
import { T } from '@/constants/theme';

// Official DAG Coach logo — use exactly as supplied, no modification.
const LOGO = require('../assets/images/icon.png');

// Legal URLs — same derivation logic as settings.tsx.
const _legalBase = (
  process.env.EXPO_PUBLIC_LEGAL_BASE_URL
  ?? (process.env.EXPO_PUBLIC_DOMAIN ? `https://${process.env.EXPO_PUBLIC_DOMAIN}` : '')
).replace(/\/$/, '');
const PRIVACY_URL = `${_legalBase}/api/legal/privacy`;
const TERMS_URL   = `${_legalBase}/api/legal/terms`;

function openUrl(url: string, label: string) {
  Linking.openURL(url).catch(() =>
    Alert.alert('Unable to open page', `Visit this URL in your browser:\n${url}`)
  );
}

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [fontsLoaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
  });

  // Single master timeline — staggered delays via interpolation
  const master = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(master, {
      toValue:         1,
      duration:        1600,
      easing:          Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, []);

  // Logo: 0 ms – 600 ms
  const logoOpacity   = master.interpolate({ inputRange: [0, 0.38], outputRange: [0, 1], extrapolate: 'clamp' });
  const logoTranslate = master.interpolate({ inputRange: [0, 0.38], outputRange: [20, 0], extrapolate: 'clamp' });

  // Tagline: 200 ms – 700 ms
  const taglineOpacity = master.interpolate({ inputRange: [0.13, 0.44], outputRange: [0, 1], extrapolate: 'clamp' });

  // Main message: 350 ms – 850 ms
  const msgOpacity   = master.interpolate({ inputRange: [0.22, 0.53], outputRange: [0, 1], extrapolate: 'clamp' });
  const msgTranslate = master.interpolate({ inputRange: [0.22, 0.53], outputRange: [10, 0], extrapolate: 'clamp' });

  // Buttons: 500 ms – 1000 ms
  const btnOpacity   = master.interpolate({ inputRange: [0.31, 0.63], outputRange: [0, 1], extrapolate: 'clamp' });
  const btnTranslate = master.interpolate({ inputRange: [0.31, 0.63], outputRange: [18, 0], extrapolate: 'clamp' });

  if (!fontsLoaded) return null;

  return (
    <View style={[s.root, { paddingTop: insets.top + T.space.md, paddingBottom: insets.bottom + T.space.xl }]}>

      {/* ── Upper third — logo hero ────────────────────────────────── */}
      <View style={s.logoZone}>
        <Animated.View style={{ opacity: logoOpacity, transform: [{ translateY: logoTranslate }] }}>
          <Image source={LOGO} style={s.logoImage} resizeMode="contain" />
        </Animated.View>
      </View>

      {/* ── Middle — tagline + main message ───────────────────────── */}
      <View style={s.messageZone}>
        <Animated.View style={{ opacity: taglineOpacity }}>
          <Text style={s.tagline}>
            YOUR CYCLING COACH THAT FITS AROUND YOUR LIFE
          </Text>
        </Animated.View>

        <Animated.View style={{ opacity: msgOpacity, transform: [{ translateY: msgTranslate }], marginTop: T.space.lg }}>
          <Text style={s.headline}>LIFE COMES FIRST.</Text>
          <Text style={s.headline}>YOUR COACHING SHOULD TOO.</Text>
        </Animated.View>
      </View>

      {/* ── Lower third — action buttons ──────────────────────────── */}
      <Animated.View style={[s.buttonZone, { opacity: btnOpacity, transform: [{ translateY: btnTranslate }] }]}>

        {/* Primary — official DAG gradient */}
        <TouchableOpacity
          onPress={() => router.push('/sign-in')}
          activeOpacity={0.85}
          style={s.primaryWrap}
        >
          <LinearGradient
            colors={T.colors.gradient as [string, string, ...string[]]}
            locations={T.colors.gradientLocations}
            start={T.colors.gradientStart}
            end={T.colors.gradientEnd}
            style={s.primaryBtn}
          >
            <Text style={s.primaryText}>Sign In</Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Secondary — dark surface, white text, orange accent */}
        <TouchableOpacity
          onPress={() => router.push('/create-account')}
          activeOpacity={0.8}
          style={s.secondaryBtn}
        >
          <Text style={s.secondaryText}>Create Account</Text>
          <Text style={s.secondaryAccent}> →</Text>
        </TouchableOpacity>

        <Text style={s.footer}>
          By continuing you agree to our{' '}
          <Text style={s.footerLink} onPress={() => openUrl(TERMS_URL, 'Terms')}>Terms</Text>
          {' '}and{' '}
          <Text style={s.footerLink} onPress={() => openUrl(PRIVACY_URL, 'Privacy Policy')}>Privacy Policy</Text>
        </Text>
      </Animated.View>

    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex:              1,
    backgroundColor:   T.colors.background,
    paddingHorizontal: T.space.lg,
  },

  // ── Logo ──────────────────────────────────────────────────────────────────
  logoZone: {
    flex:           3,
    justifyContent: 'center',
    alignItems:     'center',
  },
  logoImage: {
    width:  230,
    height: 230,
  },

  // ── Message ───────────────────────────────────────────────────────────────
  messageZone: {
    flex:           2,
    justifyContent: 'center',
    alignItems:     'center',
  },
  tagline: {
    fontSize:      10,
    fontFamily:    'Inter_500Medium',
    fontWeight:    '500' as const,
    color:         T.colors.textMuted,
    letterSpacing: 2.4,
    textAlign:     'center',
    lineHeight:    18,
  },
  headline: {
    fontSize:      22,
    fontFamily:    'Inter_700Bold',
    fontWeight:    '700' as const,
    color:         T.colors.white,
    letterSpacing: 0.8,
    textAlign:     'center',
    lineHeight:    32,
  },

  // ── Buttons ───────────────────────────────────────────────────────────────
  buttonZone: {
    flex:           2,
    justifyContent: 'flex-end',
    gap:            T.space.md,
  },

  // Gradient wrapper provides shadow; inner gradient provides visual
  primaryWrap: {
    borderRadius:  T.radius.xl,
    shadowColor:   T.colors.pink,
    shadowOffset:  { width: 0, height: 8 },
    shadowOpacity: 0.38,
    shadowRadius:  18,
    elevation:     10,
  },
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
    letterSpacing: 0.3,
  },

  secondaryBtn: {
    height:          56,
    borderRadius:    T.radius.xl,
    backgroundColor: T.colors.surface,
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    shadowColor:     T.shadow.card.shadowColor,
    shadowOffset:    T.shadow.card.shadowOffset,
    shadowOpacity:   T.shadow.card.shadowOpacity,
    shadowRadius:    T.shadow.card.shadowRadius,
    elevation:       T.shadow.card.elevation,
  },
  secondaryText: {
    fontSize:   15,
    fontFamily: 'Inter_600SemiBold',
    fontWeight: '600' as const,
    color:      T.colors.white,
  },
  secondaryAccent: {
    fontSize:   15,
    fontFamily: 'Inter_600SemiBold',
    color:      T.colors.orange,
  },

  // ── Footer ────────────────────────────────────────────────────────────────
  footer: {
    textAlign:  'center',
    fontSize:   11,
    fontFamily: 'Inter_400Regular',
    color:      T.colors.textDim,
    lineHeight: 16,
    marginTop:  T.space.xs,
  },
  footerLink: {
    color:      T.colors.orange,
    fontFamily: 'Inter_500Medium',
  },
});
