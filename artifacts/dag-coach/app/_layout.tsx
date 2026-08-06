import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { AppProvider, useApp } from '@/context/AppContext';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

const STACK_SCREENS = ['todays-ride', 'workout-details', 'complete-ride'];

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isLoading, isLoggedIn, isPasswordRecovery, profile } = useApp();
  const { isDark } = useTheme();
  const segments = useSegments();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!mounted || isLoading) return;
    const seg = segments[0] as string | undefined;
    const inTabs        = seg === '(tabs)';
    const inAuth        = seg === 'login' || seg === 'sign-in' || seg === 'create-account' || seg === 'forgot-password';
    const inOnboarding  = seg === 'onboarding';
    const inProfile     = seg === 'rider-profile';
    const inStack       = STACK_SCREENS.includes(seg ?? '');
    const inSetPassword = seg === 'set-password';

    // Password-recovery session: send to set-password regardless of other state
    if (isPasswordRecovery) {
      if (!inSetPassword) router.replace('/set-password');
      return;
    }

    if (!isLoggedIn && !inAuth) {
      router.replace('/login');
    } else if (isLoggedIn && !profile && !inOnboarding && !inProfile) {
      router.replace('/onboarding');
    } else if (isLoggedIn && profile && !inTabs && !inStack) {
      router.replace('/(tabs)');
    }
  // C-7: include segments so the effect re-runs when the active route changes.
  // router is a stable Expo Router reference and intentionally omitted.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, isLoading, isLoggedIn, isPasswordRecovery, profile, segments]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: isDark ? '#0D0D0D' : '#F4F4F6', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color="#FF008C" size="large" />
      </View>
    );
  }

  return <>{children}</>;
}

function RootLayoutNav() {
  const { isDark } = useTheme();
  const headerBg   = isDark ? '#0D0D0D' : '#F4F4F6';
  const headerTint = isDark ? '#FFFFFF' : '#1A1A1A';

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: headerBg },
        headerTintColor: headerTint,
        headerBackTitle: 'Back',
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="login"            options={{ headerShown: false }} />
      <Stack.Screen name="sign-in"          options={{ title: '', headerTransparent: true, headerTintColor: '#FFFFFF' }} />
      <Stack.Screen name="onboarding"      options={{ headerShown: false }} />
      <Stack.Screen name="create-account"   options={{ title: 'Create Account' }} />
      <Stack.Screen name="forgot-password"  options={{ title: 'Reset Password' }} />
      <Stack.Screen name="set-password"    options={{ headerShown: false }} />
      <Stack.Screen name="rider-profile"   options={{ title: 'Your Profile' }} />
      <Stack.Screen name="(tabs)"          options={{ headerShown: false }} />
      <Stack.Screen name="todays-ride"     options={{ title: "Today's Ride" }} />
      <Stack.Screen name="workout-details" options={{ title: 'Workout Details' }} />
      <Stack.Screen name="complete-ride"   options={{ title: 'Log Ride' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <ThemeProvider>
                <AppProvider>
                  <AuthGate>
                    <RootLayoutNav />
                  </AuthGate>
                </AppProvider>
              </ThemeProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
