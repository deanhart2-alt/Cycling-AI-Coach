import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** True once both env vars are present — guards all Supabase calls */
export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey);

/**
 * The web preview origin used as redirectTo in confirmation/reset emails.
 * Falls back to window.location.origin when running in a browser.
 */
export function getSiteUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return process.env.EXPO_PUBLIC_SITE_URL ?? '';
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: AsyncStorage as any,
        autoRefreshToken: true,
        persistSession: true,
        // On web: parse access_token / type from the URL hash after email redirect.
        // On native: false — deep-link handling is done via Linking separately.
        detectSessionInUrl: Platform.OS === 'web',
      },
    })
  : (null as unknown as ReturnType<typeof createClient>);
