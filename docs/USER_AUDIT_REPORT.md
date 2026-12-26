# ExploreTN User Audit Report (Post-Remediation)

**Updated:** 2026-12-26  
**Branch / Target:** `feat/unified-places-polish-ts` (PR #134) · Supabase Project: `ajxnljrhueiiuwavbrra`

## Executive Summary

All critical and high-severity user journey, RBAC, privacy, attribution, and automated regression issues found during the 2026-12-26 audit have been resolved and re-verified (`137/137` Playwright tests across `20` files, `17/17` unit `.check.ts` suites, `189/189` Python backend tests, `0` npm production vulnerabilities, and `npm run build` succeeding cleanly). Remaining items are external dashboard/credential configurations (Clerk `pk_live_` keys, Upstash Redis, Gemini fallback key, and manual coordinates for 6 rural spots not listed in Wikipedia/OSM).

## Fixed Findings Summary

1. **P0 — `/ops` RBAC Bypass Fixed:** [ops.tsx](../src/routes/ops.tsx) now verifies roles server-side via `syncUserWithServer()`, matching [admin.tsx](../src/routes/admin.tsx). Unauthenticated and spoofed `localStorage` sessions receive `403 Access Denied`.
2. **P1 — Place Bookmarking & Canonical Links Wired:** `savePlaceToCollection()` is wired across `PlaceGuideView`, `HillStationView`, `/places`, `/saved`, `/profile`, and `/settings`, using canonical `slug` URLs.
3. **P1 — Per-Account Visit Scoping:** `BeenHere` in `PlaceGuideView` scopes `getUserVisits(userId)` to the signed-in Clerk user ID.
4. **P1 — Signed-Out `/settings` & `/onboarding` Hardened:** `/settings` hides credential, health, export, and account-deletion controls behind a Clerk sign-in gate and aligns password validation hints (`Min 8 characters`). `/onboarding` uses `useAuthGuard()`, `syncUserWithServer()`, and unified preference storage.
5. **P1 — GDPR/DPDP Account Deletion Cleanup:** `DELETE /api/v1/user/delete` and `POST /api/v1/user/sync` in `src/server.ts` delete/scrub owned records across `user_profiles`, `user_stats`, and related tables and reset deleted roles to `explorer`.
6. **P2 — Photo Credits, Deduplication & Accessibility:**
   - Removed duplicate Kerala `mukurthi-national-park` row in `public.places` / `places_around` and added `UNIQUE` index `places_slug_uidx` (`1,511` total rows).
   - Populated verified Wikimedia Commons author/license attribution for all 7 previously uncredited Commons rows and switched `periyakanal-waterfalls` to `/illustrations/falls.webp` (`0` unattributed Wikimedia photos remaining).
   - Fixed `/legal/photo-credits` React duplicate-key warnings, desktop `ProfileMenu` `/profile` link, `<h1>` presence on `/profile` & `/settings`, skipped heading levels, and unlabeled `Skiper96`/close controls.
7. **P2 — API & Database Hardening:**
   - Gated `GET /api/v1/places/audit/data-quality` with `requireAdmin(request)`.
   - Applied migration `20261229_security_perf_hardening.sql`: fixed all `9` `auth_rls_initplan` policies, indexed `place_suggestions(user_id)` & `user_queries(user_id)`, locked `search_path = ''` on `6` `SECURITY DEFINER` RPCs.
8. **P3 — Playwright Suite Updated (`137/137` Passing):** Rewrote stale pre-Clerk specs (`tests/auth-checklist.spec.ts`, `tests/settings-password.spec.ts`, `tests/admin/admin-rbac.spec.ts`, `tests/admin/admin-modules.spec.ts`, `tests/deep-explorer-audit.spec.ts`) and eliminated `networkidle` flakiness.

## Remaining Items Outside Repository Code

- **6 Places Without Verified Coordinates:** Wikipedia and OpenStreetMap Nominatim returned no coordinates for `sengupathi-falls`, `ulakkai-aruvi`, `kunthukal-beach`, `gaur-vellaiyan-falls`, `koraiyar-falls`, and `jalagamparai-falls` (left `NULL` rather than fabricating locations).
- **Dashboard Configuration:** Verify Supabase **Authentication -> Third-Party Auth -> Clerk**, enable Supabase **Leaked Password Protection**, switch Vercel Clerk keys to `pk_live_` / `sk_live_`, and optionally migrate `saved_places` & `user_district_visits` from per-user `localStorage` to Supabase tables for multi-device sync.
