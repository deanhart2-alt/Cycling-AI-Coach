import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Use AsyncStorage so sessions survive app restarts
    storage: AsyncStorage as any,
    autoRefreshToken: true,
    persistSession: true,
    // Must be false for React Native — no URL scheme to detect
    detectSessionInUrl: false,
  },
});
