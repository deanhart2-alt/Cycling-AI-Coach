---
name: EAS Android Build Setup
description: EAS project link, env vars, and Android tester build configuration for DAG Coach
---

## EAS Project
- Account: `dag-coach`
- Slug: `dag-coach`
- Project ID: `96538b1d-9d2b-463e-a4e7-9cb37f08215d`
- URL: https://expo.dev/accounts/dag-coach/projects/dag-coach
- Auth: `EXPO_TOKEN` Replit secret (persists through container restarts)

## Production API
- URL: `https://cycling-ai-coach.replit.app`
- Health: `/api/healthz` → `{"status":"ok"}`
- Coach: `/api/coach` (POST, requires `message` + `context` fields per Zod schema)
- AI keys (`AI_INTEGRATIONS_OPENAI_*`) are available in the production environment

## EAS `preview` Environment Variables (all set)
- `EXPO_PUBLIC_API_URL` = `https://cycling-ai-coach.replit.app` (plaintext)
- `EXPO_PUBLIC_SITE_URL` = `https://cycling-ai-coach.replit.app` (plaintext)
- `EXPO_PUBLIC_SUPABASE_URL` = set (sensitive — not shown)
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` = set (sensitive — not shown)

## Android Tester Build Command
```bash
cd artifacts/dag-coach
eas build --platform android --profile preview --non-interactive
```
- Produces a direct-install APK (~10–15 min cloud build)
- Download link appears in EAS dashboard and is emailed to account
- No Play Store required for testers

## Outstanding Before Build Triggers
- Supabase dashboard: add `dagcoach://**` to allowed redirect URLs (needed for email auth on native)
- Build not yet triggered — awaiting user approval

**Why:** `EXPO_TOKEN` is a robot token; `eas login` sessions don't survive container restarts. Always use EXPO_TOKEN env var.
