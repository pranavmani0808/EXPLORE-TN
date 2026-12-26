# ExploreTN Production Readiness Audit (Updated)

**Audit Date:** 2026-12-26  
**Branch / Target:** `feat/unified-places-polish-ts` (PR #134) · Live Site: `https://explore-tn-ochre.vercel.app` · Supabase: `ajxnljrhueiiuwavbrra`

**Legend:** `[x]` Verified Passing · `[!]` External Dashboard / Manual Check Remaining

---

## 1. Code Quality & Architecture

- [x] **No debug statements or temporary dead files:** Deleted unreferenced `src/pages/` (`4` files) and broken untracked `src/components/ui/skiper-ui/skiper40.tsx`; reverted dangling `components.json` registry edit and removed unreferenced local temple/hero/periyakanal JPGs.
- [x] **Empty `catch` & lint hygiene:** Fixed all `7` empty `catch` blocks in `src/` and `1` in `tests/comprehensive-site-audit.spec.ts`; `npx eslint src tests --rule 'prettier/prettier: off' --rule '@typescript-eslint/no-explicit-any: off' --quiet` reports **`0` errors**.
- [x] **TypeScript (`tsc --noEmit`):** Only `1` pre-existing error remains in locked `src/routes/index.tsx:47` (`TS4111`, intentionally untouched); all other source files report `0` errors.
- [x] **Unused packages & vulnerabilities removed:** Uninstalled `15` unused packages (`21` packages removed), resolved `semver` ReDoS via `npm audit fix` (`0` vulnerabilities in `npm audit --omit=dev`), and cleared all `8` Pydantic V2 deprecation warnings in `backend/`.
- [x] **Production build succeeds:** `npm run build` completes cleanly in `1.50s` (`3,364` client modules, `.vercel/output/nitro.json`).

## 2. Frontend & Accessibility Audit

- [x] **All routes & responsive layouts verified:** `137/137` Playwright tests across `20` spec files pass (`all-pages`, `ui-logic-audit`, `comprehensive-site-audit`, `explore-tn`, `district-madurai-page`, `map-explorer`, `scroll-performance-animation`, `user-audit-fixes`, `auth-checklist`, `settings-password`, `admin/*`, `supabase-places-map-search`, `town-page`, `plan-route-flow`, `verify-*`, `virudhunagar-database-map`, `illustrations-and-credits`, `deep-explorer-audit`).
- [x] **Accessibility & heading semantics:** `/profile` and `/settings` render semantic `<h1>`, skipped heading levels resolved, interactive controls labeled, and `/legal/photo-credits` emits `0` duplicate-key warnings.
- [!] **Cross-browser / real device testing:** Verified on headless Chromium desktop & mobile viewports; Safari/WebKit, Firefox, and physical handset checks remain manual.

## 3. Backend & API Audit

- [x] **Admin endpoint hardening:** Gated `GET /api/v1/places/audit/data-quality` behind `requireAdmin(request)` in `src/server.ts`; `/docs`, `/redoc`, and `/openapi.json` disabled when `ENVIRONMENT=production` in `backend/app/main.py`.
- [x] **Backend test suite:** `OPENSERP_API_KEY=ci-placeholder python3 -m pytest backend/tests -q` passed **`189/189`** tests with `0` warnings.
- [!] **External serverless dependencies:** Vercel `explore-tn` still lacks optional `UPSTASH_REDIS_REST_URL`/`TOKEN` (distributed rate limiting falls back to per-isolate memory); AI narrative planning uses `NVIDIA_API_KEY` with automatic fallback to the rule-based planner.

## 4. Database Audit (`ajxnljrhueiiuwavbrra`)

- [x] **Performance advisors resolved:** Applied `20261229_security_perf_hardening.sql`; `unindexed_foreign_keys` (`0`), `auth_rls_initplan` (`0`, down from `9` WARN).
- [x] **Data & schema integrity:** Deleted duplicate Kerala `mukurthi-national-park`, added unique index `places_slug_uidx`, backfilled verified Wikimedia Commons attribution on `7` places, and switched `periyakanal-waterfalls` to `/illustrations/falls.webp` (`public.places`: `1,511` rows, `0` unattributed Commons images).
- [x] **Function search paths locked:** Set `search_path = ''` on `count_guest_plan`, `live_share_get`, `live_share_start`, `live_share_stop`, `live_share_update`, and `submit_community_post`.
- [!] **External Supabase checks:** Configure **Authentication -> Email confirmation, Leaked Password Protection, Google OAuth, Redirect URLs**, and custom SMTP (Brevo/Resend), consider adding manual GPS surveys for the `6` rural places lacking Wikipedia/OSM coordinates, and run a backup/restore drill.

## 5. DevOps, Security & Analytics

- [x] **Vercel Web Analytics enabled:** Turned on `webAnalytics` for project `explore-tn` (`prj_jN4kkHCouDlfpaRmOCPA2qzRSWsJ`) via Vercel API and wired lazy `@vercel/analytics` `inject()` for production hostnames in `src/routes/__root.tsx`.
- [!] **Production Vercel Environment Variables Required (Owner Dashboard):**
  - Configure Supabase Auth redirect URLs and custom SMTP in the Supabase Dashboard.
  - Optionally configure `VITE_SITE_URL`, `VITE_CONTACT_EMAIL`, `EXPLORETN_ADMIN_SIGNING_KEY`, `EXPLORETN_SECURITY_SECRET`, `NVIDIA_API_KEY`, `NVIDIA_MODEL`, and `UPSTASH_REDIS_REST_*`.
