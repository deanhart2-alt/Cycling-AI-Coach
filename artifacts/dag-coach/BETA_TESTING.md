# DAG Coach — Closed Beta Distribution Guide

**Version:** 0.1.0 Beta  
**Package:** `app.dagcoach.beta`  
**Build type:** Android APK (direct install, no Play Store required)  
**Data storage:** 100% on-device — AsyncStorage — no server, no account sync

---

## What you currently have

The Replit project runs a **web preview** of DAG Coach for development. It does not currently produce an Android APK. To get a real installable APK for testers, you need to trigger a **cloud build via EAS** (Expo Application Services). The build runs on Expo's servers — not locally — so no Android Studio is needed.

This guide walks you through the one-time setup and the single build command.

---

## Part 1 — Build the APK (you do this once)

### Prerequisites

You need a **free Expo account** at [expo.dev](https://expo.dev). Sign up takes 60 seconds.

### Step 1 — Open a terminal in Replit

Open the **Shell** tab in Replit (bottom panel).

### Step 2 — Navigate to the app directory

```bash
cd artifacts/dag-coach
```

### Step 3 — Install EAS CLI

```bash
npm install -g eas-cli
```

If that fails due to permissions, use:

```bash
npx eas-cli --version
```

(This uses `npx` to run without installing globally — works the same way.)

### Step 4 — Log in to your Expo account

```bash
eas login
```

This prints a URL. Open it in your browser, log in, and the shell authenticates automatically.

### Step 5 — Trigger the beta build

```bash
eas build --platform android --profile preview
```

On first run, EAS asks:
- **"Would you like to create a new EAS project?"** → Yes
- **"Generate a new Android Keystore?"** → Yes (EAS manages it — you don't need to do anything)

The build queues on Expo's cloud servers. **It takes approximately 10–20 minutes.**

### Step 6 — Get the download link

When the build finishes, EAS prints a URL like:

```
https://expo.dev/artifacts/eas/xxxxxxxxxxxxxx.apk
```

This link is valid for **30 days** and can be downloaded directly — no Expo account required for testers.

You can also find it at **expo.dev → Your project → Builds**.

---

## Part 2 — Distribute to testers

### Option A — Direct APK link (recommended for 10 people)

Send each tester the EAS download URL. They open it in their phone's browser and download the APK directly.

### Option B — Download and share via WhatsApp / Google Drive

1. Download the APK to your computer from the EAS link
2. Upload it to Google Drive, Dropbox, or send directly via WhatsApp/email
3. Testers download from there

---

## Part 3 — Tester installation instructions

**Send this section to your beta testers.**

---

### Installing DAG Coach Beta on Android

DAG Coach is distributed as a direct APK (it's not on the Play Store yet). You need to allow your phone to install apps from outside the Play Store. This is safe — it's a standard process for beta testing.

#### Step 1 — Allow installation from your browser

**Android 8 or newer (most phones since 2018):**

1. Open **Settings**
2. Tap **Apps** (or Application Manager)
3. Tap the three-dot menu → **Special app access** → **Install unknown apps**
4. Find your browser (Chrome, Firefox, or Samsung Internet)
5. Toggle **"Allow from this source"** to ON

**Older Android (before 8):**

1. Open **Settings**
2. Tap **Security** or **Privacy**
3. Toggle **"Unknown sources"** to ON

#### Step 2 — Download and install

1. Open the link sent by your coach in your phone's browser
2. Tap **Download** — the APK file saves to your Downloads folder
3. When the download finishes, tap **Open** (or find `dagcoach.apk` in your Downloads)
4. Tap **Install**
5. If Google Play Protect shows a warning, tap **Install anyway** — this is normal for apps outside the Play Store

#### Step 3 — Open DAG Coach

Find **DAG Coach** in your app drawer. Tap to open.

#### Step 4 — Create your account

1. Tap **New rider? Create an account**
2. Enter an email address (any email — this is stored locally, no verification email is sent)
3. Enter a password (6+ characters — stored locally only)
4. Tap **Create Account**
5. Complete the short onboarding (name, goal, training days, hours per week)
6. Your personalised training plan is generated immediately

---

## Part 4 — Data storage and persistence

| Question | Answer |
|---|---|
| Where is data stored? | On your device only. Uses Android's AsyncStorage (app-private database) |
| Does data survive closing the app? | Yes — persists indefinitely |
| Does data survive a device restart? | Yes |
| Does data survive installing a new APK (same package name)? | Yes — updates preserve all data |
| Can two testers see each other's data? | No — each device is completely independent |
| Is anything sent to a server? | No — no network calls, no analytics, no crash reporting |
| What deletes data? | Uninstalling the app, or Settings → Apps → DAG Coach → Clear Data |

**Fresh user confirmation checklist:**
1. Create account with any email + password ✓
2. Complete 5-step onboarding (name, goal, days, hours) ✓
3. Training plan generated immediately ✓
4. Close app completely (swipe away from recents) ✓
5. Reopen app — account and plan intact ✓
6. Restart phone ✓
7. Reopen app — still intact ✓

---

## Part 5 — Limitations testers should know

| Limitation | Detail |
|---|---|
| **Local auth only** | Email/password is stored locally. Any password works to log back in — there is no server authentication. Don't use a real password you use elsewhere. |
| **FTP defaults to 200w** | The onboarding sets FTP (cycling power baseline) to 200w. Testers can update it in Settings → Update my profile. |
| **No plan regeneration UI** | Changing your goal or available days in Settings regenerates the plan automatically, but there's no explicit "regenerate" button. |
| **Zwift export (workout details)** | The "Export to Zwift (.zwo)" button works on Android. It uses the Android share sheet to save or send the file. |
| **No notifications** | Training reminders are not implemented in this beta. |
| **No iCloud/Google account sync** | Data is device-only. If you reset or lose your phone, data is gone. |
| **Beta APK link expires in 30 days** | The EAS download URL is valid for 30 days. Build a new one before it expires if needed. |

---

## Part 6 — Future builds

When you make changes and want to push an update:

```bash
cd artifacts/dag-coach
eas build --platform android --profile preview
```

A new APK is produced. Testers download and install it on top of the existing install — **all their data is preserved** because the package name (`app.dagcoach.beta`) stays the same.

To increment the version for a new build, update these two values in `app.json`:
- `"version"` → e.g. `"0.2.0"`
- `"android.versionCode"` → increment by 1 (e.g. `2`, `3`, etc.)

---

## Troubleshooting

**"App not installed" error on Android**  
The APK may have downloaded incompletely. Delete it and re-download.

**"Parse error" on install**  
Same cause as above — corrupted download. Try again.

**Play Protect blocks installation**  
Tap "More details" → "Install anyway". This is normal for non-Play-Store apps.

**Tester forgot their password**  
Since auth is local, they can enter any password and it will work (authentication is simulated for this offline beta). They'll land on the same profile.

**App crashes on launch**  
Uninstall and reinstall. If it persists, capture a screenshot of the error and send to the developer.

---

## App identifier summary

| Field | Value |
|---|---|
| App name | DAG Coach |
| Android package | `app.dagcoach.beta` |
| Version | 0.1.0 Beta |
| Version code | 1 |
| EAS build profile | `preview` |
| Build output | `.apk` (direct install) |
