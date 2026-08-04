# DAG Coach — Beta Testing Guide
**Version 0.1.0 Beta | Package: app.dagcoach.beta**

---

## Overview

There are two ways to get DAG Coach onto a tester's Android phone:

| Method | Time to share | What testers need |
|--------|--------------|-------------------|
| **A — Expo Go link** (recommended) | Available after deploy | Install Expo Go (free, Play Store) |
| **B — Standalone APK** | ~20 min after running 2 commands | Allow unknown installs |

Both methods run the same app and the same training engine. Method A is the fastest way to get testers running today. Method B produces a fully standalone app with the DAG Coach icon on the home screen.

---

## METHOD A — Share a Link via Expo Go (Fastest)

### Step 1 — Publish the app

Click **Publish** in the Replit workspace. This runs the production build and serves the app at a permanent `*.replit.app` URL. You will see the URL after publishing.

### Step 2 — Send testers this message

```
Hey! You're invited to beta test DAG Coach — a personalised cycling
coach app.

To run it:
1. Install "Expo Go" from the Play Store (it's free)
   → https://play.google.com/store/apps/details?id=host.exp.exponent
2. Open this link on your phone: [YOUR PUBLISHED URL]
   The app should open automatically in Expo Go.
   If it doesn't, tap "Open in Expo Go" on the page.

Let me know what you think!
```

### Tester installation steps (Android)

1. Install **Expo Go** from the Play Store (one-time, ~50 MB)
2. Open the link on their phone in Chrome
3. The page auto-redirects to Expo Go, which loads DAG Coach
4. If the redirect doesn't fire: tap **"Open in Expo Go"** on the page
5. First load takes ~5–10 seconds while assets download

### What the tester sees

- A full-screen DAG Coach experience inside Expo Go
- Complete onboarding, training plans, planner, chat coach, settings
- All data saved on their device — nothing is shared between testers
- The app behaves identically to a native build

### Limitations of this method

- Expo Go app must be installed (not DAG Coach as a standalone icon)
- The task-switcher shows "Expo Go", not "DAG Coach"
- If the published URL changes, the link must be re-sent
- iOS testers can also use this method (Expo Go is on the App Store too)

---

## METHOD B — Standalone APK (No Expo Go needed)

Produces a real `.apk` file with the DAG Coach name and icon. Testers install it directly — no Expo Go required.

### Prerequisites

- Free account at https://expo.dev
- Run these commands once from the Replit Shell:

```bash
cd artifacts/dag-coach
npm install -g eas-cli
eas login          # opens browser OAuth — sign in with your Expo account
eas build --platform android --profile preview
```

When prompted:
- "Create a new EAS project?" → **Yes**
- "Generate a new Android Keystore?" → **Yes**

Build takes **10–20 minutes** on Expo's servers (no local Android Studio needed).

### After the build

EAS prints a shareable APK download URL, valid for 30 days. Send that URL to testers.

### Tester installation steps (Android)

1. Open the APK link in Chrome on their phone
2. Tap **Download**
3. After download, tap **Open**
4. If Play Protect warns: tap **Install anyway**
5. Find **DAG Coach** in the app drawer

If they get "Install blocked":
- Settings → Apps → Special app access → Install unknown apps → Chrome → Allow

### Re-building after code changes

```bash
cd artifacts/dag-coach
eas build --platform android --profile preview
```

EAS writes `extra.eas.projectId` into `app.json` after the first build — this is expected, leave it in place.

---

## Part 3 — User Data Storage

| Question | Answer |
|----------|--------|
| Where is data stored? | `AsyncStorage` on the device (SQLite-backed, private to the app) |
| Persists after app close? | ✅ Yes |
| Persists after device restart? | ✅ Yes |
| Persists after app update (same package)? | ✅ Yes |
| Lost if app is uninstalled? | ✅ Yes — that clears the storage |
| Shared between testers? | ❌ No — each device is completely independent |
| Backed up to a server? | ❌ No — all data stays on-device |

### Confirming data persistence (fresh user flow)

1. Open the app → complete onboarding (name, goal, training days, hours)
2. Check the Home tab — training plan and next workout shown ✓
3. Force-close the app
4. Reopen — profile, plan, and history intact ✓

---

## Part 4 — Known Limitations

Tell testers upfront:

1. **Auth is simulated** — any password works for login; no server validates it. Ask testers not to reuse a real password
2. **FTP defaults to 200w** — can be changed in Settings → Update my profile after onboarding
3. **No push notifications** — testers won't receive training reminders
4. **Expo Go branding** (Method A only) — the task-switcher shows "Expo Go" rather than "DAG Coach"; the APK method (Method B) shows proper branding
5. **APK link expires in 30 days** (Method B) — re-run `eas build` to get a fresh link; tester data survives updates
6. **Android only for APK** — iOS requires an Apple Developer account ($99/yr); iOS testers can use Method A (Expo Go)

---

## Part 5 — EAS Build Config Reference

```
eas.json profile:  preview
Build type:        APK (direct install)
Distribution:      internal
Platform:          android
Package:           app.dagcoach.beta
Version:           0.1.0
versionCode:       1
```

Production AAB (Play Store) is pre-configured in the `production` profile when you're ready.
