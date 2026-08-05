---
name: Supabase + Expo environment setup
description: How EXPO_PUBLIC_ env vars work with Supabase in the dag-coach Expo app, and the crash-guard pattern required.
---

## Rule
`EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` must be set as Replit Secrets before the Expo workflow starts. Metro bakes `EXPO_PUBLIC_*` vars into the JS bundle at start time — restarting the workflow after secrets are added is required for them to take effect.

**Why:** `createClient('', ...)` throws synchronously on import ("supabaseUrl is required"), crashing the entire app before any screen renders. There is no way to catch this at the call site without a guard.

## How to apply
In `lib/supabase.ts`, always guard `createClient` behind a check:

```typescript
export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey);
export const supabase = isSupabaseConfigured ? createClient(...) : null as any;
```

All consumers (`AppContext.tsx`, `login.tsx`, `create-account.tsx`, `forgot-password.tsx`) must check `isSupabaseConfigured` before calling `supabase.*` and show a friendly "not configured" message otherwise.

## Auth architecture
- `supabase.auth.onAuthStateChange` in `AppProvider` is the single source of truth — fires `INITIAL_SESSION` on startup (restores persisted session from AsyncStorage) and `SIGNED_IN`/`SIGNED_OUT` on explicit actions.
- AsyncStorage session adapter: pass `storage: AsyncStorage as any` to `createClient` options.
- All rider data is keyed by user ID: `profile_${userId}`, `workouts_${userId}`, etc.
- Legacy flat-key migration runs once on first authenticated load.
- `login()` was removed from `AppContextType`; screens call `supabase.auth.signInWithPassword` / `signUp` directly.
