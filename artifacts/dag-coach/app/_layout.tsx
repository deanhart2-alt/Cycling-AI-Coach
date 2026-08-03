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

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

const STACK_SCREENS = ['todays-ride', 'workout-details', 'complete-ride'];

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isLoading, isLoggedIn, profile } = useApp();
  const segments = useSegments();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!mounted || isLoading) return;
    const seg = segments[0] as string | undefined;
    const inTabs = seg === '(tabs)';
    const inAuth = seg === 'login' || seg === 'create-account';
    const inProfile = seg === 'rider-profile';
    const inStack = STACK_SCREENS.includes(seg ?? '');

    if (!isLoggedIn && !inAuth) {
      // Not logged in and not on an auth screen → send to login
      router.replace('/login');
    } else if (isLoggedIn && !profile && !inProfile) {
      // Logged in but no profile completed — redirect unconditionally.
      // This covers the race where expo-router restores (tabs) as the initial
      // segment before isLoading clears, which previously bypassed the guard.
      router.replace('/rider-profile');
    } else if (isLoggedIn && profile && !inTabs && !inStack) {
      // Profile exists but not yet on the main tab navigator → go home.
      // This also handles first-time save: saveProfile() sets profile state,
      // AuthGate fires while the user is still on /rider-profile, and this
      // condition navigates them to (tabs) — no race condition.
      router.replace('/(tabs)');
    }
  }, [mounted, isLoading, isLoggedIn, profile]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0D0D0D', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color="#E85D04" size="large" />
      </View>
    );
  }

  return <>{children}</>;
}

function RootLayoutNav() {
  return (
    <Stack>
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen
        name="create-account"
        options={{
          title: 'Create Account',
          headerStyle: { backgroundColor: '#0D0D0D' },
          headerTintColor: '#FFFFFF',
          headerBackTitle: 'Back',
          headerShadowVisible: false,
        }}
      />
      <Stack.Screen
        name="rider-profile"
        options={{
          title: 'Your Profile',
          headerStyle: { backgroundColor: '#0D0D0D' },
          headerTintColor: '#FFFFFF',
          headerBackTitle: 'Back',
          headerShadowVisible: false,
        }}
      />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="todays-ride"
        options={{
          title: "Today's Ride",
          headerStyle: { backgroundColor: '#0D0D0D' },
          headerTintColor: '#FFFFFF',
          headerBackTitle: 'Back',
          headerShadowVisible: false,
        }}
      />
      <Stack.Screen
        name="workout-details"
        options={{
          title: 'Workout Details',
          headerStyle: { backgroundColor: '#0D0D0D' },
          headerTintColor: '#FFFFFF',
          headerBackTitle: 'Back',
          headerShadowVisible: false,
        }}
      />
      <Stack.Screen
        name="complete-ride"
        options={{
          title: 'Complete Ride',
          headerStyle: { backgroundColor: '#0D0D0D' },
          headerTintColor: '#FFFFFF',
          headerBackTitle: 'Back',
          headerShadowVisible: false,
        }}
      />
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
              <AppProvider>
                <AuthGate>
                  <RootLayoutNav />
                </AuthGate>
              </AppProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
