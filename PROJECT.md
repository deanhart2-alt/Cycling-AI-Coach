# DAG Coach — Project Documentation

> **Version:** 0.1.0 — Stable MVP  
> **Last updated:** August 2026  
> **Status:** Feature-complete MVP with real Supabase authentication

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Current Features](#2-current-features)
3. [Folder and File Structure](#3-folder-and-file-structure)
4. [Technology Stack](#4-technology-stack)
5. [Supabase Authentication Flow](#5-supabase-authentication-flow)
6. [Database Schema and Tables](#6-database-schema-and-tables)
7. [Environment Variables and Secrets](#7-environment-variables-and-secrets)
8. [Running the Project Locally](#8-running-the-project-locally)
9. [Deploying and Publishing the App](#9-deploying-and-publishing-the-app)
10. [AI Coach Architecture](#10-ai-coach-architecture)
11. [Training Engine Overview](#11-training-engine-overview)
12. [Navigation and Screen Descriptions](#12-navigation-and-screen-descriptions)
13. [Known Issues](#13-known-issues)
14. [Future Roadmap and Feature Backlog](#14-future-roadmap-and-feature-backlog)
15. [Changelog](#15-changelog)

---

## 1. Project Overview

**DAG Coach** is a personalised cycling training app for everyday riders. It generates a structured weekly training plan based on the rider's goal, FTP (Functional Threshold Power), availability, and life context. A built-in coach chat provides personalised guidance, motivation, and recovery advice.

### Core philosophy

- **Life-first scheduling** — the plan adapts to how many days and hours the rider actually has, not an idealised training week.
- **Purpose-led coaching** — every session comes with a plain-English explanation of *why* you are doing it, what physiological adaptation it targets, and how to fuel and recover from it.
- **Privacy by design** — all training data is stored on the device (AsyncStorage). No training data is sent to a server in this version.
- **Inclusive** — the coach responds to menstrual cycle context, mental health signals, injury, family and work pressures, and periods of return from absence.

### Monorepo context

DAG Coach lives in a pnpm monorepo at `artifacts/dag-coach/`. The monorepo also contains an API server (`artifacts/api-server/`) and a mockup sandbox (`artifacts/mockup-sandbox/`). Each artifact is a self-contained package within the workspace.

---

## 2. Current Features

### Authentication (Supabase)
- Email + password sign-up with email confirmation
- Email + password sign-in
- Forgot password flow — sends a reset email
- Password reset via deep link (web: URL hash detection; native: handled separately)
- Session persistence across app restarts via AsyncStorage
- Automatic session refresh

### Onboarding
- 5-step wizard collecting: rider name, primary goal, available training days, weekly hours, and FTP
- Sensible defaults at every step (FTP defaults to 200w)
- Full profile editing from Settings after initial setup

### Training Plan
- Automatic weekly plan generation based on rider profile
- 7 supported goals: Mental Wellbeing, General Fitness, Weight Loss, Get Faster, First Sportive, Race Preparation, Return After Injury
- Plan auto-refreshes: current week always covered; next week generated from Thursday onward
- Each workout carries: title, type, duration, TSS, Intensity Factor (IF), warm-up, main intervals, cool-down, nutrition notes, recovery advice, coaching objective, and a personal "Why am I doing this?" note

### Planner Screen
- Full calendar view of the generated training week
- Tap any day to see the full workout detail

### Workout Screen (Today's Ride)
- Today's workout shown on the Home tab
- Full interval breakdown with watts and cadence targets expressed in both %FTP and absolute watts
- Coach notes, physiological objective, nutrition guidance, and post-ride recovery advice

### Ride Logging
- Mark any workout complete with a 1–5 feeling scale and free-text notes
- Completed rides persisted in AsyncStorage, keyed to the Supabase user id

### Coach Chat
- Conversational interface with the DAG Coach persona
- Inverted FlatList (newest messages at bottom)
- Typing indicator while the coach formulates a reply
- Keyboard-aware layout: input stays above keyboard on iOS, Android, and mobile web
- Auto-scroll to latest message when keyboard opens or a new message arrives

### Settings
- Dark / light / system theme toggle
- Sign out
- Link to full profile edit

---

## 3. Folder and File Structure

```
artifacts/dag-coach/
├── app/                          # Expo Router screens (file-based routing)
│   ├── _layout.tsx               # Root layout — providers, AuthGate, Stack navigator
│   ├── login.tsx                 # Sign-in screen
│   ├── create-account.tsx        # Sign-up screen
│   ├── forgot-password.tsx       # Request password reset email
│   ├── set-password.tsx          # Set new password after reset email link
│   ├── onboarding.tsx            # 5-step profile wizard (first-run only)
│   ├── rider-profile.tsx         # Full profile edit (accessible from Settings)
│   ├── todays-ride.tsx           # Detailed workout screen
│   ├── workout-details.tsx       # Workout detail view (from Planner)
│   ├── complete-ride.tsx         # Log a completed ride
│   ├── +not-found.tsx            # 404 fallback
│   └── (tabs)/                   # Bottom tab screens
│       ├── _layout.tsx           # Tab bar layout (native glass / classic)
│       ├── index.tsx             # Home — today's ride + weekly summary
│       ├── planner.tsx           # Calendar / weekly planner
│       ├── chat.tsx              # Coach chat screen
│       └── settings.tsx          # Settings and sign-out
│
├── assets/
│   └── images/
│       ├── icon.png              # App icon (iOS / web)
│       └── adaptive-icon.png     # Android adaptive icon foreground
│
├── components/
│   ├── ErrorBoundary.tsx         # React error boundary wrapper
│   ├── ErrorFallback.tsx         # Fallback UI shown on unhandled error
│   └── KeyboardAwareScrollViewCompat.tsx  # Compat shim
│
├── constants/
│   └── colors.ts                 # Light and dark palette tokens
│
├── context/
│   ├── AppContext.tsx            # ALL business logic: auth state, training engine,
│   │                             # plan generation, coach replies, AsyncStorage I/O
│   └── ThemeContext.tsx          # Dark/light/system theme provider
│
├── hooks/
│   └── useColors.ts              # Returns current palette from ThemeContext
│
├── lib/
│   └── supabase.ts               # Supabase client, isSupabaseConfigured guard, getSiteUrl()
│
├── scripts/
│   ├── test-engine.js            # Node script: runs 309 training engine tests
│   ├── validate-zwo.js           # Validates ZWO export format
│   └── build.js                  # Static web build helper
│
├── server/
│   ├── serve.js                  # Express server for static web build
│   └── templates/
│       └── landing-page.html     # Landing page HTML template
│
├── utils/
│   └── zwoExport.ts              # Export workout to Zwift ZWO format
│
├── app.json                      # Expo app configuration
├── eas.json                      # EAS Build profiles (preview APK + production AAB)
├── package.json                  # Workspace package manifest
├── tsconfig.json                 # TypeScript config (extends expo/tsconfig.base)
├── babel.config.js               # Babel config (React Compiler enabled)
├── metro.config.js               # Metro bundler config
├── expo-env.d.ts                 # Expo-generated type declarations
└── BETA_TESTING.md               # How to share the app with beta testers
```

---

## 4. Technology Stack

| Layer | Technology | Version | Notes |
|-------|-----------|---------|-------|
| **Framework** | Expo | ~54.0.27 | Managed workflow, New Architecture enabled |
| **Runtime** | React Native | 0.81.5 | Via Expo |
| **Language** | TypeScript | ~5.9.2 | Strict mode, typed Expo Router routes |
| **Routing** | Expo Router | ~6.0.17 | File-based, Stack + Tabs, typed routes |
| **Auth** | Supabase Auth | ^2.112.0 | Email/password, session in AsyncStorage |
| **Local storage** | AsyncStorage | 2.2.0 | All training data; scoped by Supabase user id |
| **State** | React Context | (built-in) | Single `AppContext` for all app state |
| **Server state** | TanStack React Query | (catalog) | Available but not yet used for data fetching |
| **UI / styling** | React Native StyleSheet | — | No external component library |
| **Icons** | @expo/vector-icons (Feather) + expo-symbols | — | Feather on Android/web; SF Symbols on iOS |
| **Typography** | Inter (Google Fonts) | ^0.4.0 | 400 / 500 / 600 / 700 weights |
| **Animations** | React Native Reanimated | ~4.1.1 | Available; used by keyboard controller |
| **Keyboard** | react-native-keyboard-controller | 1.18.5 | KeyboardProvider wraps root; KeyboardAvoidingView in chat |
| **Gestures** | react-native-gesture-handler | ~2.28.0 | GestureHandlerRootView wraps root |
| **Safe area** | react-native-safe-area-context | ~5.6.0 | SafeAreaProvider wraps root; useSafeAreaInsets() used in screens |
| **Tab bar (iOS)** | expo-glass-effect | ~0.1.4 | Liquid Glass tab bar on iOS 26+; falls back to classic BlurView |
| **Haptics** | expo-haptics | ~15.0.8 | Light haptic on message send |
| **Web** | react-native-web | ^0.21.0 | Web target for browser preview |
| **Build** | EAS Build | ≥ 16.0.0 CLI | Preview APK + production AAB profiles |
| **Monorepo** | pnpm workspaces | — | Root workspace; each artifact is a package |
| **React Compiler** | babel-plugin-react-compiler | beta | Enabled in babel.config.js + app.json experiments |

---

## 5. Supabase Authentication Flow

### Client setup (`lib/supabase.ts`)

```typescript
export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: AsyncStorage,        // persist session on device
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',  // pick up #access_token from URL on web
      },
    })
  : (null as unknown as ReturnType<typeof createClient>);
```

**`isSupabaseConfigured`** must be checked before every Supabase call. If the env vars are absent the client is `null` and calling it crashes synchronously.

**`getSiteUrl()`** returns `window.location.origin` in a browser, or `EXPO_PUBLIC_SITE_URL` on native. Used as `emailRedirectTo` / `redirectTo` in all email-based auth calls.

### Auth state machine (`context/AppContext.tsx`)

All auth state is derived from a single `supabase.auth.onAuthStateChange` listener. There is no other source of truth.

```
App starts
  └─ onAuthStateChange fires with INITIAL_SESSION
       ├─ session exists  →  setUser(session.user)  →  loadUserData(userId)
       └─ no session      →  setUser(null)  →  clearUserData()

User signs in (login.tsx)
  └─ supabase.auth.signInWithPassword({ email, password })
       └─ onAuthStateChange fires SIGNED_IN  →  loadUserData(userId)

User signs up (create-account.tsx)
  └─ supabase.auth.signUp({ email, password, options: { emailRedirectTo } })
       └─ confirmation email sent  →  screen shows "check your email"

User confirms email (clicks link in email)
  └─ browser opens at EXPO_PUBLIC_SITE_URL  →  URL contains #access_token
  └─ detectSessionInUrl:true picks it up  →  SIGNED_IN event  →  loadUserData

User requests password reset (forgot-password.tsx)
  └─ supabase.auth.resetPasswordForEmail(email, { redirectTo: getSiteUrl() })
       └─ reset email sent  →  screen shows "check your email"

User clicks reset link
  └─ browser opens at EXPO_PUBLIC_SITE_URL  →  URL contains type=recovery
  └─ onAuthStateChange fires PASSWORD_RECOVERY
       └─ setIsPasswordRecovery(true)  →  AuthGate routes to /set-password

User sets new password (set-password.tsx)
  └─ supabase.auth.updateUser({ password: newPassword })
  └─ clearPasswordRecovery()  →  AuthGate routes to /(tabs)

User signs out (settings.tsx)
  └─ supabase.auth.signOut()
       └─ onAuthStateChange fires SIGNED_OUT  →  clearUserData()  →  AuthGate routes to /login
```

### AuthGate (`app/_layout.tsx`)

`AuthGate` runs on every auth state change and enforces routing rules:

| Condition | Route to |
|-----------|----------|
| `isPasswordRecovery === true` | `/set-password` |
| `!isLoggedIn` | `/login` |
| `isLoggedIn && !profile` | `/onboarding` |
| `isLoggedIn && profile` | `/(tabs)` |

Auth screens (`login`, `create-account`, `forgot-password`) are always accessible without a session.

### Email redirect configuration (Supabase dashboard)

The following URL must be added to **Authentication → URL Configuration → Redirect URLs** in the Supabase dashboard:

```
https://fa7a0c8d-dd70-4e34-8631-40da8b24e5ae-00-16ctgh9fa2f9o.expo.spock.replit.dev
```

Without this, Supabase rejects the `redirectTo` parameter and email links fall back to the project's Site URL instead of the Replit preview.

---

## 6. Database Schema and Tables

> **Note:** In the current MVP, all user data (rider profile, workouts, completed rides, chat messages) is stored entirely in **device-local AsyncStorage**. No training data tables exist in Supabase yet.

### Supabase usage in this version

Supabase is used **only for authentication** (the `auth` schema managed by Supabase):

| Table | Location | Purpose |
|-------|----------|---------|
| `auth.users` | Supabase-managed | Stores email, hashed password, email confirmation status |
| `auth.sessions` | Supabase-managed | JWT sessions; refreshed automatically |

### AsyncStorage keys (device-local)

All keys are namespaced by Supabase user id to prevent data leakage between accounts on a shared device:

| Key pattern | Type | Contents |
|-------------|------|---------|
| `profile_{userId}` | JSON | `RiderProfile` object |
| `workouts_{userId}` | JSON | `Workout[]` array — current + next week's plan |
| `completedRides_{userId}` | JSON | `CompletedRide[]` array |
| `chatMessages_{userId}` | JSON | `ChatMessage[]` array |

### Legacy key migration

On first login after the Supabase migration, `migrateLegacyKeys()` runs automatically. It moves any data stored under the old flat keys (`profile`, `workouts`, `completedRides`, `chatMessages`) to the user-scoped keys and deletes the originals. This is a one-time operation per user.

### Planned schema (future — see Roadmap)

When cross-device sync is added, the following tables should be created in Supabase:

```sql
-- Rider profiles
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  data        jsonb not null,          -- serialised RiderProfile
  updated_at  timestamptz default now()
);

-- Generated workouts
create table public.workouts (
  id          text not null,           -- "{date}-{type}"
  user_id     uuid not null references auth.users(id) on delete cascade,
  date        date not null,
  data        jsonb not null,          -- serialised Workout
  primary key (user_id, id)
);

-- Completed rides
create table public.completed_rides (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  workout_id  text not null,
  date        date not null,
  feeling     text,
  notes       text
);
```

All tables should have Row Level Security (RLS) enabled with a policy of `auth.uid() = user_id`.

---

## 7. Environment Variables and Secrets

### Required secrets (Replit Secrets — never commit to source)

| Secret name | Where set | Purpose |
|-------------|-----------|---------|
| `EXPO_PUBLIC_SUPABASE_URL` | Replit Secrets | Supabase project URL (e.g. `https://xxxx.supabase.co`) |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Replit Secrets | Supabase anon/public key |
| `SESSION_SECRET` | Replit Secrets | Used by the API server; not used by the mobile app |

### Public environment variables (not secret)

| Variable | Where set | Purpose |
|----------|-----------|---------|
| `EXPO_PUBLIC_SITE_URL` | Replit shared env var | The Replit Expo web preview origin — used as `emailRedirectTo` / `redirectTo` in Supabase auth email calls. Value: `https://fa7a0c8d-dd70-4e34-8631-40da8b24e5ae-00-16ctgh9fa2f9o.expo.spock.replit.dev` |

### Automatic variables (injected by Replit at runtime)

| Variable | Purpose |
|----------|---------|
| `REPLIT_EXPO_DEV_DOMAIN` | Used as `EXPO_PACKAGER_PROXY_URL` for Metro |
| `REPLIT_DEV_DOMAIN` | Set as `EXPO_PUBLIC_DOMAIN` and `REACT_NATIVE_PACKAGER_HOSTNAME` |
| `REPL_ID` | Set as `EXPO_PUBLIC_REPL_ID` |
| `PORT` | Expo Metro port; assigned by Replit to avoid collisions |

### `EXPO_PUBLIC_` prefix

All variables prefixed `EXPO_PUBLIC_` are inlined into the JavaScript bundle at build time and are **visible to end users**. Never put secrets in `EXPO_PUBLIC_` variables. API keys and auth secrets belong in Replit Secrets only.

---

## 8. Running the Project Locally

### Prerequisites

- Node.js 20+
- pnpm 9+ (`npm install -g pnpm`)
- An Expo account (for EAS builds; not required for local dev)
- A Supabase project (free tier is sufficient)

### 1. Clone and install

```bash
git clone <repo-url>
cd <repo-root>
pnpm install
```

### 2. Set environment variables

Create `artifacts/dag-coach/.env.local`:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
EXPO_PUBLIC_SITE_URL=http://localhost:8081
```

> On Replit, these are set as Secrets / shared env vars — `.env.local` is for local development only.

### 3. Supabase setup

1. Create a new project at https://supabase.com
2. Go to **Authentication → Providers** — Email is enabled by default
3. Go to **Authentication → URL Configuration**:
   - Set **Site URL** to your local dev URL (e.g. `http://localhost:8081`)
   - Add your dev URL to **Redirect URLs**
4. No additional tables are needed for this version

### 4. Start the development server

```bash
# From the repo root:
pnpm --filter @workspace/dag-coach run dev

# Or from inside the artifact directory:
cd artifacts/dag-coach
pnpm dev
```

Metro starts on the port specified by `$PORT` (or 8081 by default). Open `http://localhost:8081` in a browser for the web version, or scan the QR code with Expo Go on your device.

### 5. Run the engine tests

```bash
cd artifacts/dag-coach
node scripts/test-engine.js
```

Expected output: `309 tests passed`. All training engine logic is covered by these tests. They must stay green.

### 6. Type-check

```bash
cd artifacts/dag-coach
pnpm typecheck
```

No errors expected.

---

## 9. Deploying and Publishing the App

### Option A — Replit Publish (web preview)

Click **Publish** in the Replit workspace. This creates a permanent `*.replit.app` URL. The app runs as a React Native Web app in the browser. Suitable for sharing with beta testers immediately — no Expo Go required.

After publishing, update `EXPO_PUBLIC_SITE_URL` to the production `*.replit.app` URL and update the Supabase redirect URL list to include it.

### Option B — Expo Go link (for mobile testers)

1. Publish the app via Replit (Option A above)
2. Send testers the published URL
3. Testers install Expo Go from the Play Store / App Store
4. Open the URL on their phone — it auto-redirects to Expo Go

### Option C — Standalone Android APK (no Expo Go)

```bash
cd artifacts/dag-coach
npm install -g eas-cli
eas login               # authenticate with your Expo account
eas build --platform android --profile preview
```

- Build runs on Expo's servers (10–20 minutes)
- EAS returns a shareable APK download URL (valid 30 days)
- Send the URL to testers; they tap Download → Install
- If Play Protect warns, tap "Install anyway"

**Re-building after code changes:**

```bash
eas build --platform android --profile preview
```

### Option D — Production App Store (AAB)

```bash
eas build --platform android --profile production
eas submit --platform android   # submits to Play Store
```

iOS requires an Apple Developer account ($99/yr). Configure the `ios` section in `eas.json` when ready.

### EAS build profiles (`eas.json`)

| Profile | Platform | Type | Distribution | Channel |
|---------|----------|------|-------------|---------|
| `preview` | Android | APK | Internal | preview |
| `production` | Android | App Bundle | — | production |

---

## 10. AI Coach Architecture

### Current implementation: rule-based local engine

The coach is entirely local and runs on-device. There is no external AI API call.

**Location:** `context/AppContext.tsx` — `coachReply()` function (lines 695–743)

**How it works:**

1. User sends a message via `chat.tsx` → `sendMessage(content)` in `AppContext`
2. User message is appended to `chatMessages` state and persisted to AsyncStorage
3. A `setTimeout` of **1,200ms** simulates the coach "thinking"
4. `coachReply(message, profile)` is called synchronously — it lowercases the message and runs a sequence of `RegExp.test()` checks

**Topic coverage (ordered by priority):**

| Pattern | Coach response topic |
|---------|---------------------|
| `stress|anxious|overwhelmed|burned out` | Emotional support, no-pressure framing |
| `low motivation|can't be bothered` | Normalising low motivation, action before feeling |
| `mental health|mood|depression|feeling down` | Mental wellbeing support, plan adaptation |
| `cycle|period|menstrual|hormones|pms|luteal` | Menstrual cycle coaching — phase-specific guidance |
| `tired|fatigue|exhausted|dead legs` | Recovery priority, sleep, hydration |
| `ftp|fitness test|power test` | FTP test protocol (20-min effort × 0.95) |
| `race|event|goal|target` | Goal-specific encouragement |
| `pain|hurt|injury|ache|sore knee` | Injury — do not train through pain |
| `weight|lose|lighter|lean|diet` | Fuelling over restriction |
| `zwift|indoor|trainer|turbo` | Indoor training advice |
| `zone 2|z2|easy ride|base` | Zone 2 science explanation |
| `skip|miss|can't ride|busy|kids|family|work` | Life-first — no guilt, consistency over perfection |
| `hi|hello|hey|good morning` | Greeting + invitation to share |
| `nutrition|eat|food|carbs|protein|fuel` | Fuelling timing and quantities |
| `cadence|rpm|spin|pedaling` | Cadence targets and why they matter |
| `sleep|sleeping|insomnia` | Sleep as the primary recovery tool |
| `busy|overwhelmed|juggling|balance` | Reassurance about real-life constraints |
| *(no match)* | One of 5 rotating default coaching messages |

**Reply personalisation:** every reply uses `profile?.name?.split(' ')[0]` (first name) and conditionally references `profile.targetEvent`, `profile.zwiftUser`, and `profile.goal`.

### Planned upgrade: real AI (see Roadmap)

The local engine is designed to be a drop-in replacement. `coachReply()` should be replaced with an async call to a language model API (OpenAI, Anthropic, or Gemini via Replit AI Integrations). The message history in `chatMessages` already forms a usable conversation context.

---

## 11. Training Engine Overview

The entire training engine lives in `context/AppContext.tsx`. It is purely functional — no network calls, no async operations.

### Key types

```typescript
type WorkoutType = 'endurance' | 'tempo' | 'threshold' | 'vo2max' | 'recovery' | 'rest';

interface RiderProfile {
  ftp: string;               // functional threshold power in watts
  goal: string;              // one of 7 goal keys
  daysAvailable: string[];   // ['Monday', 'Wednesday', 'Saturday']
  weeklyHours: string;       // e.g. "6.5"
  // ... + demographic, wellbeing, and preference fields
}

interface Workout {
  type: WorkoutType;
  durationMins: number;
  tss: number;               // Training Stress Score = (mins/60) × IF² × 100
  estimatedIF: number;       // Intensity Factor (ratio to FTP)
  warmup: WorkoutInterval;
  intervals: WorkoutInterval[];
  cooldown: WorkoutInterval;
  coachNotes: string;        // "Why am I doing this?" — goal-specific
  coachingObjective: string; // Physiological adaptation this session trains
  nutritionNotes: string;    // Pre/during-ride fuelling guidance
  recoveryAdvice: string;    // Post-ride recovery guidance
}
```

### Plan generation (`generateWeekWorkouts`)

1. Parse `ftp`, `weeklyHours`, and `daysAvailable` from profile
2. Sort available days Monday-first (Sunday treated as 7)
3. Look up `GOAL_CONFIG[profile.goal]` — each goal has an ordered `template` of session types
4. Slice the template to `nDays` — e.g. a rider with 3 days gets the first 3 session types
5. Interleave hard (threshold/vo2max/tempo) and easy sessions with `spaceSessionsAcrossDays()` so no two hard sessions are adjacent
6. Calculate `avgMins = (weeklyHours × 60) / nDays`
7. Scale each session's duration by type factor × goal's `durationScale`
8. Build each `Workout` with `buildWorkout(date, type, ftp, duration, goal)`

### Session builders (`buildWorkout`)

Each `WorkoutType` has its own builder that constructs intervals using `mkInterval()`:

```typescript
function mkInterval(label, durationMins, ftp, pMin, pMax, cadMin, cadMax, isRecovery, description)
// → wattsMin = round(ftp × pMin), wattsMax = round(ftp × pMax)
```

**Power zone reference:**

| Session type | Zone | %FTP range | IF |
|-------------|------|-----------|-----|
| Recovery | 1 | 40–55% | 0.50 |
| Endurance | 2 | 56–75% (or 50–68% for gentle goals) | 0.62–0.65 |
| Tempo | 3 | 76–90% | 0.83 |
| Threshold | 4 | 91–105% | 0.96 |
| VO2max | 5 | 106–120% | 1.10 |

### Goals and their templates

| Goal key | Label | Session template (ordered priority) | Scale |
|---------|-------|-----------------------------------|-------|
| `wellbeing` | Mental wellbeing | endurance, endurance, recovery, endurance, recovery, rest, rest | 0.85× |
| `fitness` | General fitness | endurance, tempo, recovery, endurance, threshold, endurance, recovery | 1.0× |
| `weightloss` | Weight loss | endurance, endurance, recovery, endurance, tempo, endurance, recovery | 1.2× |
| `faster` | Get faster | threshold, vo2max, endurance, endurance, recovery, tempo, recovery | 1.0× |
| `sportive` | First sportive | endurance, tempo, recovery, endurance, endurance, tempo, recovery | 1.15× |
| `race` | Race preparation | threshold, vo2max, tempo, endurance, recovery, endurance, recovery | 1.0× |
| `return` | Return after injury | recovery, endurance, recovery, endurance, rest, endurance, recovery | 0.7× |

### Plan refresh (`refreshPlanIfNeeded`)

Called on every app load after a profile is found. Rules:
- If the current week's Monday is not covered → regenerate the current week
- If it is Thursday or later and next week's Monday is not covered → also generate next week
- Historical workouts (before current week) are preserved

### TSS calculation

```typescript
tss(durationMins: number, IF: number): number {
  return Math.round((durationMins / 60) × IF² × 100);
}
```

---

## 12. Navigation and Screen Descriptions

### Provider stack (root layout)

```
SafeAreaProvider
└─ ErrorBoundary
   └─ QueryClientProvider (TanStack React Query)
      └─ GestureHandlerRootView
         └─ KeyboardProvider (react-native-keyboard-controller)
            └─ ThemeProvider
               └─ AppProvider (all app state + training engine)
                  └─ AuthGate (routing enforcement)
                     └─ Stack navigator
```

### Route map

| Route | Screen | Auth required | Description |
|-------|--------|--------------|-------------|
| `/login` | `app/login.tsx` | No | Email + password sign-in. "Forgot password?" link. "Create an account" link. |
| `/create-account` | `app/create-account.tsx` | No | Email + password sign-up. On success shows a "check your email" confirmation screen. |
| `/forgot-password` | `app/forgot-password.tsx` | No | Sends a Supabase password reset email. Shows "email sent" state. |
| `/set-password` | `app/set-password.tsx` | Session (recovery) | Enter and confirm a new password after clicking a reset email link. Only reachable when `isPasswordRecovery === true`. |
| `/onboarding` | `app/onboarding.tsx` | Yes | 5-step wizard shown once, on first login before any profile exists. Calls `saveProfile()` on completion. |
| `/rider-profile` | `app/rider-profile.tsx` | Yes | Full profile edit form. Accessible from Settings. Calls `saveProfile()` on save, regenerating the plan. |
| `/(tabs)` | Tab navigator | Yes | Shell for the four main tabs. |
| `/(tabs)/index` | Home | Yes | Shows today's workout card (type, duration, TSS). Tap → `todays-ride`. Weekly summary bar below. |
| `/(tabs)/planner` | Planner | Yes | 7-day calendar for the current training week. Each day shows workout type and duration. Tap → `workout-details`. |
| `/(tabs)/chat` | Coach chat | Yes | Inverted message list + text input. Sends to `sendMessage()`. Coach replies after 1.2s. |
| `/(tabs)/settings` | Settings | Yes | Theme toggle (light/dark/auto), "Edit profile" link, "Sign out" button. |
| `/todays-ride` | Today's ride | Yes | Full workout detail: warm-up, intervals, cool-down. Each interval shows watts range, cadence, description. "Log this ride" CTA → `complete-ride`. |
| `/workout-details` | Workout details | Yes | Same layout as `todays-ride` but for any day from the Planner. |
| `/complete-ride` | Log ride | Yes | Feeling selector (1–5) + free-text notes. Calls `completeRide()`. Returns to Home. |

### Tab bar

The tab bar renders conditionally:
- **iOS 26+ with Liquid Glass available** (`isLiquidGlassAvailable()` returns true) → `NativeTabs` from `expo-router/unstable-native-tabs`
- **All other platforms** → `ClassicTabLayout` using `expo-router`'s `Tabs` with a `BlurView` background on iOS and a solid background on Android/web

The tab bar is `position: 'absolute'` — screens extend behind it and must add bottom padding to clear it (`TAB_BAR_BASE` = 84px on web, 49px on native).

---

## 13. Known Issues

### Open issues

| # | Issue | Severity | Workaround |
|---|-------|----------|-----------|
| 1 | **Supabase redirect URL not yet added** | Medium | Email confirmation and password reset links redirect to the Supabase project's Site URL instead of the Replit preview. Fix: add the Replit Expo URL to Supabase → Authentication → Redirect URLs. |
| 2 | **No email confirmation re-send UI** | Low | Users who don't receive the confirmation email must use Supabase's email re-send via the dashboard or a direct API call. |
| 3 | **Native deep-link handling not configured** | Medium | On a physical device, clicking a confirmation or reset email link opens a browser but does not deep-link back into the native app. `expo-linking` configuration and a custom URL scheme handler are needed. |
| 4 | **No push notifications** | Low | Testers receive no reminders about upcoming workouts. |
| 5 | **`BETA_TESTING.md` references simulated auth** | Low | The file predates the Supabase integration and has not been updated to reflect real authentication. |
| 6 | **iOS App Store not set up** | Low | iOS users can test via Expo Go, but a standalone iOS build requires an Apple Developer account. |
| 7 | **Coach chat has no message history limit** | Low | Very long chat histories are stored entirely in AsyncStorage and loaded into memory on each login. Performance may degrade after hundreds of messages. |

---

## 14. Future Roadmap and Feature Backlog

### Near-term (next sprint)

| Priority | Feature | Notes |
|----------|---------|-------|
| 🔴 High | **Real AI coach** | Replace `coachReply()` with an async call to a language model. Use OpenAI / Anthropic / Gemini via Replit AI Integrations. Pass `chatMessages` as conversation context + `profile` as a system prompt. |
| 🔴 High | **Native deep-link configuration** | Handle `dagcoach://` URL scheme so confirmation/reset email links open the native app. Requires `expo-linking` setup and Supabase URL config. |
| 🔴 High | **Update BETA_TESTING.md** | Remove references to simulated auth; document real Supabase auth flow. |
| 🟡 Medium | **Supabase DB sync** | Persist profile, workouts, and completed rides to Supabase tables so data survives app reinstalls and is shared across devices. |
| 🟡 Medium | **Account deletion** | Allow users to delete their account and all associated data (Supabase user + AsyncStorage). Required for App Store compliance. |
| 🟡 Medium | **Resend confirmation email** | Button on the login screen for users who didn't receive their confirmation email. |

### Medium-term

| Feature | Description |
|---------|-------------|
| **Push notifications** | Daily ride reminders using Expo Notifications + a server-side cron job |
| **Training load chart** | Weekly TSS visualisation — acute (7-day) vs chronic (42-day) training load |
| **ZWO export** | Export today's workout as a `.zwo` file for Zwift (utils/zwoExport.ts is already written) |
| **Menstrual cycle planner** | Integrate `cyclePhase` from the rider profile into plan generation — reduce intensity in the luteal phase automatically |
| **FTP test workflow** | Guided 20-minute FTP test with live timer and auto-update of FTP on completion |
| **Heart rate zone support** | Alternative to power-based training for riders without a power meter |
| **Plan adjustment** | Let riders mark a session as "too easy" / "too hard" and have the engine recalibrate |

### Long-term

| Feature | Description |
|---------|-------------|
| **iOS standalone build** | Apple Developer account + EAS submit to App Store |
| **Strava integration** | Import completed activities to auto-log rides and actual power data |
| **Multi-week periodisation** | Base → Build → Peak → Taper phases across a 12–16 week block |
| **Coach personalisation** | Coach learns from ride logs (feeling ratings, notes) to adjust plan intensity |
| **Offline-first AI** | Run a small language model on-device (llama.cpp / Core ML) for private coaching with no API costs |

---

## 15. Changelog

### v0.1.0 — Stable MVP (August 2026)

**First stable version. All core features complete.**

#### Authentication (Supabase)
- Replaced simulated authentication (any-password AsyncStorage flag) with real Supabase Auth
- Implemented `signInWithPassword`, `signUp`, `resetPasswordForEmail`, `updateUser`
- Auth state derived entirely from `onAuthStateChange` — single source of truth
- Session persisted to AsyncStorage via `@react-native-async-storage/async-storage`
- `detectSessionInUrl: Platform.OS === 'web'` — web preview picks up `#access_token` from email link redirect
- `PASSWORD_RECOVERY` event handled — sets `isPasswordRecovery` flag, routes to new `/set-password` screen
- `EXPO_PUBLIC_SITE_URL` added as a shared env var pointing to the Replit Expo preview origin
- `isSupabaseConfigured` guard prevents synchronous crash when env vars are absent
- Added `getSiteUrl()` helper — returns `window.location.origin` in browser, env var on native

#### New screens
- `app/forgot-password.tsx` — request password reset email
- `app/set-password.tsx` — set new password after clicking reset email link

#### Data architecture
- All AsyncStorage keys namespaced to Supabase user id (`profile_{userId}`, etc.)
- One-time migration: `migrateLegacyKeys()` moves pre-Supabase flat keys to user-scoped keys on first login

#### Coach chat keyboard layout
- Fixed input bar bottom padding — now correctly clears the absolute-positioned tab bar on all platforms (84px web, 49px + insets.bottom native)
- `KeyboardAvoidingView` behavior: `"height"` on Android, `"padding"` on iOS and web
- Auto-scroll to latest message on keyboard open (`keyboardWillShow` / `keyboardDidShow`)
- Auto-scroll to latest message when a new coach reply arrives
- Auto-scroll on send
- `keyboardDismissMode="none"` — tapping a message bubble does not dismiss the keyboard

#### Training engine
- 309 automated tests — all pass
- 7 training goals: wellbeing, fitness, weightloss, faster, sportive, race, return
- 5 session types with full interval builders: endurance, tempo, threshold, vo2max, recovery
- Per-session: warm-up, main intervals, cool-down, TSS, IF, coach notes, physiological objective, nutrition notes, recovery advice
- Hard/easy session interleaving to prevent back-to-back hard days
- Plan auto-refresh: current week always covered; next week generated from Thursday onward

#### TypeScript
- All `error TS` type errors resolved — `tsc --noEmit` passes clean

---

*This document should be kept up to date as new features are added. The training engine tests (`scripts/test-engine.js`) must stay green (309/309) after any change to `AppContext.tsx`.*
