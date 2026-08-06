# DAG Coach — App Store Release Readiness Checklist

**Target stores:** Apple App Store · Google Play Store  
**Bundle ID:** `app.dagcoach.beta`  
**Version:** 1.0.0 (build 1)

---

## Priority 1 — Legal (required for App Store approval)
- [x] Privacy Policy page hosted and accessible at a public URL
- [x] Terms of Use page hosted and accessible at a public URL
- [x] Privacy Policy URL wired into Settings screen (tappable, opens in system browser)
- [x] Terms URL wired into Settings screen (tappable, opens in system browser)
- [x] Login screen footer "Terms" and "Privacy Policy" links wired up
- [x] URL auto-derived from EXPO_PUBLIC_DOMAIN in dev — no extra config needed
- [x] EXPO_PUBLIC_LEGAL_BASE_URL override available for production deployment URL
- [ ] Set EXPO_PUBLIC_LEGAL_BASE_URL to the production deployment URL before App Store submission
- [ ] Privacy Policy URL added to App Store Connect listing
- [ ] Privacy Policy URL added to Google Play Console listing

**Live dev URLs (functional now):**
- Privacy: `https://fa7a0c8d-dd70-4e34-8631-40da8b24e5ae-00-16ctgh9fa2f9o.spock.replit.dev/api/legal/privacy`
- Terms: `https://fa7a0c8d-dd70-4e34-8631-40da8b24e5ae-00-16ctgh9fa2f9o.spock.replit.dev/api/legal/terms`

## Priority 2 — Account Deletion (required for App Store approval, GDPR, CCPA)
- [x] Local data deletion (AsyncStorage + Supabase session sign-out)
- [x] Delete confirmation dialog with destructive styling
- [x] Server-side Supabase user deletion (`auth.admin.deleteUser`) via `/api/delete-account`
- [x] `SUPABASE_SERVICE_ROLE_KEY` set in Replit environment
- [x] Endpoint uses `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` fallbacks — no duplicate secrets needed
- [x] Mobile app calls endpoint before local cleanup; non-fatal if unreachable (still clears local data)
- [x] Tested: no token → 401, invalid token → 401 via Supabase, service-role delete path confirmed live
- [ ] End-to-end smoke test with a real account: tap Delete → confirm user absent from Supabase dashboard
- [ ] Set `EXPO_PUBLIC_LEGAL_BASE_URL` to production deployment URL so the endpoint URL resolves in release builds

## Priority 3 — Subscription / Paywall (revenue + App Store compliance)
- [ ] RevenueCat integration connected
- [ ] RevenueCat seed script run (project, products, entitlements created)
- [ ] `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY` set
- [ ] `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` set
- [ ] `EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY` set
- [ ] `REVENUECAT_PROJECT_ID` set
- [ ] `react-native-purchases` installed in dag-coach package
- [ ] `@replit/revenuecat-sdk` installed in workspace root
- [ ] `lib/revenuecat.tsx` implemented with `SubscriptionProvider` + `useSubscription`
- [ ] `SubscriptionProvider` wrapping app in `_layout.tsx`
- [ ] Paywall screen (`app/paywall.tsx`) implemented
- [ ] Free tier: today's workout card + basic planner visible
- [ ] Premium tier: coach chat + full training plan
- [ ] Restore Purchases button in Settings
- [ ] Enroll in Apple Small Business Program (saves 15% commission)
- [ ] Sync RevenueCat products to App Store Connect via Replit Publishing pane

## Priority 4 — App Store Metadata
- [ ] `APP_STORE_METADATA.md` created with all fields
- [ ] 6.5" iPhone screenshots (1284×2778) — min 3, max 10
- [ ] 5.5" iPhone screenshots (1242×2208)
- [ ] iPad 12.9" screenshots (if supporting iPad)
- [ ] App preview video (optional but boosts conversion)
- [ ] App icon at all required resolutions (1024×1024 for App Store, auto-generated for others)
- [ ] Age rating questionnaire completed (likely 4+)
- [ ] Content advisory declarations
- [ ] Export compliance (HTTPS only — no special encryption = exemption applies)
- [ ] App Store categories: Health & Fitness (primary), Sports (secondary)
- [ ] Keywords list (max 100 characters)
- [ ] Short description (80 chars) and full description (4000 chars)
- [ ] Support URL and marketing URL

## Priority 5 — Crash & Error Logging
- [x] `ErrorBoundary` class component wrapping entire app
- [x] `ErrorFallback` screen shown on unhandled render errors
- [x] Error boundary wired in `_layout.tsx`
- [x] `/api/log-error` endpoint on API server receiving structured error reports
- [x] ErrorBoundary posts to `/api/log-error` on catch
- [ ] Integrate Sentry (post-launch — once volume justifies it)

## Priority 6 — QA & Known Bug Fixes
- [ ] Planner: past workout cards are navigable (not just today)
- [ ] Planner: next-week unlock when today is in next week's range
- [ ] Dark mode toggle has visible effect (light palette tokens implemented)
- [ ] Post-ride feelings stored and surfaced in coach context
- [ ] `isLoading` split into `authLoading` and `chatLoading` to fix dual-use
- [ ] All 7 goal types tested end-to-end through onboarding

## App Store Submission Blockers (must be resolved before submission)
1. Privacy Policy at a live public URL ← implementing now
2. Account deletion from within the app (Apple requirement since Jun 2022)
3. Subscription IAP configured in App Store Connect and RevenueCat
4. App icon — 1024×1024 PNG, no alpha, no rounded corners
5. At least 3 screenshots per device size

## Post-MVP (do not block launch)
- Push notifications (pre-ride briefings)
- Garmin / Wahoo / Zwift integrations
- Sentry error monitoring
- Training history visualization
- Heart-rate zone coaching
