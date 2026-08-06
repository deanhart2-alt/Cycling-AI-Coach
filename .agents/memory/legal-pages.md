---
name: Legal Pages Architecture
description: How Privacy Policy and Terms of Use are hosted and wired into the DAG Coach app.
---

## Hosting

Legal pages are served by the API server artifact (`artifacts/api-server`) as Express routes in `src/routes/legal.ts`.

Routes:
- `GET /api/legal/privacy` → full HTML Privacy Policy
- `GET /api/legal/terms`   → full HTML Terms of Use

Both are under the `/api` prefix (which is the artifact's path per `artifact.toml`), so they are reachable at the Replit domain root.

## URL Resolution in the Mobile App

The URL base is constructed in **both** `app/login.tsx` and `app/(tabs)/settings.tsx` using the same logic:

```typescript
const _legalBase = (
  process.env.EXPO_PUBLIC_LEGAL_BASE_URL
  ?? (process.env.EXPO_PUBLIC_DOMAIN ? `https://${process.env.EXPO_PUBLIC_DOMAIN}` : '')
).replace(/\/$/, '');
const PRIVACY_URL = `${_legalBase}/api/legal/privacy`;
const TERMS_URL   = `${_legalBase}/api/legal/terms`;
```

- `EXPO_PUBLIC_DOMAIN` is already injected by the Expo workflow (`EXPO_PUBLIC_DOMAIN=$REPLIT_DEV_DOMAIN`) — so links work in dev without any extra config.
- `EXPO_PUBLIC_LEGAL_BASE_URL` is the production override — set this to the deployed API server URL (e.g. `https://dagcoach.replit.app`) before App Store submission.

**Why:** The API server is on a different subdomain from the Expo dev client, so we can't derive the API URL from `EXPO_PUBLIC_SITE_URL`. `EXPO_PUBLIC_DOMAIN` (= `REPLIT_DEV_DOMAIN`) is the correct base for the API.

## Entry Points in the App

1. **Settings screen** — "Privacy Policy" and "Terms of Use" rows in the About section
2. **Login / welcome screen** — footer text: "By continuing you agree to our Terms and Privacy Policy"

Both use `Linking.openURL()` which opens in the system browser (Safari on iOS, Chrome/default on Android).

## App Store Submission

Before submission:
1. Deploy the project (the API server must be deployed, not just the Expo app)
2. Set `EXPO_PUBLIC_LEGAL_BASE_URL` to the production domain in the Replit environment
3. Rebuild the Expo static build
4. Supply the Privacy Policy URL in App Store Connect and Google Play Console
