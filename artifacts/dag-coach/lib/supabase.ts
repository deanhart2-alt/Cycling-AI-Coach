import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** True once both env vars are present — guards all Supabase calls */
export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey);

// Defer createClient so a missing URL never crashes the module on import.
// All callers must check isSupabaseConfigured before using this export.
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: AsyncStorage as any,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : (null as ReturnType<typeof createClient>);
