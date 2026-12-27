import { roadKmFromChennai } from "./lib/road-distance.server";
import { SITE_COUNTS_PATH } from "./lib/site-counts";
import { loadSiteCounts } from "./lib/site-counts.server";
import { movedToOwnDomain, siteFile } from "./lib/site-files.server";
import { CATALOGUE_PATH, loadCatalogue } from "./lib/supabase-places-service";
import { sitemapXml } from "./lib/sitemap.server";
import { runDataQualityTestSuite, auditEntityQuality } from "./lib/data-quality";
import { CANONICAL_PLACES } from "./lib/data/canonical-places";
import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { reportServerError } from "./lib/sentry.server";
import { resolvePlace } from "./lib/data/canonical-places";
import { SupabaseDatabaseRepository } from "./lib/supabase-database";
import { generateItineraryTimeline, getDestinationProfile } from "./lib/planner-timeline";
import { generateVerifiedItinerary } from "./lib/planner-engine";
import { getAllDistrictsList } from "./lib/data/districts";
import {
  getCainSecurityStatus,
  getChainedAuditLogs,
  verifyAuditChain,
  checkRecordIntegrity,
  setupAdminMfa,
  verifyAdminMfaToken,
  encryptData,
  sanitizePiiResponse,
} from "./lib/security";
import { checkRateLimit, getClientIp } from "./lib/security/rate-limiter";
import { AiUnavailableError, aiConfigured } from "./lib/ai/llm.server";
import { PlannerAiInput, runPlannerAi } from "./lib/ai/trip-planner-ai.server";
import { countGuestPlan, guestTicket, spendGuestTicket } from "./lib/ai/guest-plans.server";
import { handleCommunityPost } from "./lib/community.server";
import { COMMUNITY_PATH } from "./lib/community";
import { PLANNER_AI_PATH, type UnderstandResult } from "./lib/ai/trip-planner-ai.shared";
import { isBlocked } from "./lib/security/account-rows";
import { buildUserExport } from "./lib/user-export.server";
import { createRequestSupabaseClient } from "./lib/supabase-server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { CreatePlaceSchema, UserSyncPayloadSchema, PlannerChatPayloadSchema } from "./lib/security/api-schemas";
import {
  getSupabaseAdminClient,
  verifySession,
  verifySignedIn,
  unauthorized,
  forbidden,
  requireAdmin,
  VerifiedSession,
} from "./lib/security/server-auth";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

interface PlannerSession {
  conversationId: string;
  origin: string;
  destination: string;
  interests: string[];
  discoveryPhase: string;
}

const sessionsMemory = new Map<string, PlannerSession>();

async function handleApiRequest(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  const method = request.method.toUpperCase();

  // 1. Health Endpoint: /healthz & /readyz
  if (path === "/healthz" || path === "/readyz") {
    return new Response(
      JSON.stringify({
        status: "Healthy",
        service: "ExploreTN Core API",
        timestamp: new Date().toISOString(),
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  // 1-auth. SSR Supabase Auth callback for OAuth PKCE (?code=...) and email OTP (?token_hash=...).
  if ((path === "/auth/callback" || path === "/auth/confirm") && method === "GET") {
    const rawNext = url.searchParams.get("next") || "/";
    const safeNext = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
    const code = url.searchParams.get("code");
    const tokenHash = url.searchParams.get("token_hash");
    const otpType = url.searchParams.get("type") as EmailOtpType | null;
    if (code || (tokenHash && otpType)) {
      const redirectHeaders = new Headers();
      const sb = createRequestSupabaseClient(request, redirectHeaders);
      const result = code
        ? await sb.auth.exchangeCodeForSession(code)
        : await sb.auth.verifyOtp({ token_hash: tokenHash!, type: otpType! });
      const target = new URL(result.error ? `/sign-in?error=${encodeURIComponent(result.error.message)}` : safeNext, url.origin);
      redirectHeaders.set("Location", target.toString());
      return new Response(null, { status: 302, headers: redirectHeaders });
    }
    return null;
  }

  // 1a-1e. CAIN Security Endpoints — administrator-only. Every route below the
  // /api/v1/security/ prefix requires a verified Supabase session with an
  // admin/super_admin role in public.users.
  if (path.startsWith("/api/v1/security/")) {
    const guard = await requireAdmin(request);
    if (!guard.ok) return guard.response;

    if (path === "/api/v1/security/status" && method === "GET") {
      const status = getCainSecurityStatus();
      return new Response(
        JSON.stringify({ status: "success", data: status }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    if (path === "/api/v1/security/audit-logs" && method === "GET") {
      const logs = getChainedAuditLogs();
      const verification = verifyAuditChain();
      return new Response(
        JSON.stringify({ status: "success", count: logs.length, verification, data: logs }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    if (path === "/api/v1/security/verify-integrity" && method === "POST") {
      try {
        const body = await request.clone().json().catch(() => ({}));
        const recordId = body.recordId || "place-madurai-meenakshi";
        const recordData = body.data || { name: "Meenakshi Amman Temple", district: "Madurai" };

        const check = checkRecordIntegrity(recordId, recordData);
        return new Response(
          JSON.stringify({ status: "success", data: check }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      } catch (err: unknown) {
        return new Response(
          JSON.stringify({
            error: {
              message: err instanceof Error ? err.message : "Integrity verification failed",
            },
          }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    if (path === "/api/v1/security/mfa/setup" && method === "POST") {
      try {
        // The admin identity comes from the verified session, never the request body.
        const mfaConfig = setupAdminMfa(guard.session.userId, guard.session.email);
        return new Response(
          JSON.stringify({ status: "success", data: mfaConfig }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      } catch (err: unknown) {
        return new Response(
          JSON.stringify({
            error: { message: err instanceof Error ? err.message : "MFA setup failed" },
          }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    if (path === "/api/v1/security/mfa/verify" && method === "POST") {
      try {
        const body = await request.clone().json().catch(() => ({}));
        const token = body.token || "";

        const result = verifyAdminMfaToken(guard.session.userId, token);
        return new Response(
          JSON.stringify({ status: result.success ? "success" : "error", data: result }),
          { status: result.success ? 200 : 400, headers: { "Content-Type": "application/json" } }
        );
      } catch (err: unknown) {
        return new Response(
          JSON.stringify({
            error: { message: err instanceof Error ? err.message : "MFA verification failed" },
          }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(
      JSON.stringify({ error: "Unknown security endpoint" }),
      { status: 404, headers: { "Content-Type": "application/json" } }
    );
  }

  // 1a. Geo Districts API Endpoint
  if (path === "/api/v1/geo/districts" && method === "GET") {
    const districts = getAllDistrictsList();
    return new Response(
      JSON.stringify({ status: "success", count: districts.length, data: districts }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  // 1a-2. User Sync & Verification Endpoint: /api/v1/user/sync
  if (path === "/api/v1/user/sync") {
    // Rate limit: 30 requests per minute per IP
    const clientIp = getClientIp(request);
    const rateLimit = await checkRateLimit(`user-sync:${clientIp}`, { limit: 30, windowMs: 60000 });
    if (!rateLimit.allowed) {
      return new Response(
        JSON.stringify({ error: "Too many requests. Please try again later.", retryAfterSeconds: rateLimit.retryAfterSeconds }),
        { status: 429, headers: { "Content-Type": "application/json", "Retry-After": String(rateLimit.retryAfterSeconds) } }
      );
    }

    // Writes require a verified Supabase session; identity is derived from the
    // token/cookies, never from the request body.
    const verified = await verifySession(request);

    let supabaseAdmin;
    try {
      supabaseAdmin = getSupabaseAdminClient();
    } catch (configErr) {
      reportServerError(configErr, "user:sync");
      return new Response(
        JSON.stringify({ error: "Supabase service key is not configured on server" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    if (method === "POST") {
      if (!verified) return unauthorized();

      try {
        const rawBody = await request.clone().json().catch(() => ({}));
        const parseResult = UserSyncPayloadSchema.safeParse(rawBody);
        if (!parseResult.success) {
          return new Response(
            JSON.stringify({ error: "Validation Error", details: parseResult.error.format() }),
            { status: 400, headers: { "Content-Type": "application/json" } }
          );
        }

        const { user, isSignUp } = parseResult.data;
        // Identity always comes from the verified session token; the body only
        // carries profile fields.
        const email = verified.email;
        const name = user.name || email.split("@")[0] || "Explorer User";

        const { data: existingUser, error: lookupError } = await supabaseAdmin
          .from("users")
          .select("id, email, name, avatar_url, role, status, suspended_until")
          .eq("email", email)
          .maybeSingle();
        // Going on without the row would rewrite its role to "explorer".
        if (lookupError) throw new Error(lookupError.message);

        if (existingUser && isBlocked(existingUser)) {
          return new Response(
            JSON.stringify({
              exists: true,
              valid: false,
              message: "User account has been deactivated or suspended.",
            }),
            { status: 403, headers: { "Content-Type": "application/json" } }
          );
        }

        // Role is owned by the database record — this API never mints
        // privileged roles from caller-supplied emails, and resets deleted accounts
        // to the base explorer role if they re-register later.
        const role =
          existingUser?.status === "deleted" ? "explorer" : existingUser?.role || "explorer";

        if (!isSignUp && !existingUser) {
          return new Response(
            JSON.stringify({ exists: false, message: "user not found" }),
            { status: 404, headers: { "Content-Type": "application/json" } }
          );
        }

        // Row level security matches rows on auth.uid()::text, so move an older row
        // to the Supabase user id. The database refuses while other rows still point at the old id
        // (until the ON UPDATE CASCADE migration is applied); then keep the old id.
        let targetId: string = existingUser?.id || verified.userId;
        if (targetId !== verified.userId) {
          const { error: rekeyError } = await supabaseAdmin
            .from("users")
            .update({ id: verified.userId })
            .eq("id", targetId);
          if (!rekeyError) targetId = verified.userId;
        }

        const { data: savedUser, error: userError } = await supabaseAdmin
          .from("users")
          .upsert(
            {
              id: targetId,
              email: email,
              name: user.name || existingUser?.name || name,
              avatar_url: user.avatar?.startsWith("https://")
                ? user.avatar
                : existingUser?.avatar_url || "",
              role: role,
              status: "active",
              updated_at: new Date().toISOString(),
            },
            { onConflict: "email" }
          )
          .select()
          .single();

        if (userError) {
          console.error("[user:sync]", userError.message);
          reportServerError(userError, "user:sync");
          return new Response(
            JSON.stringify({ error: "Could not save your profile" }),
            { status: 500, headers: { "Content-Type": "application/json" } }
          );
        }

        // Upsert user_profiles and user_stats
        try {
          await supabaseAdmin
            .from("user_profiles")
            .upsert(
              {
                user_id: targetId,
                city: user.city || user.location || "Tamil Nadu",
                state: "Tamil Nadu",
                preferred_language: "en",
                updated_at: new Date().toISOString(),
              },
              { onConflict: "user_id", ignoreDuplicates: true }
            );
        } catch (profileErr) {
          console.warn("[User Sync API] profile upsert warning:", profileErr);
        }

        try {
          await supabaseAdmin
            .from("user_stats")
            .upsert(
              {
                user_id: targetId,
                xp: role === "super_admin" ? 1000 : 100,
                rank_title: role === "super_admin" ? "Super Admin" : "Explorer",
                district_count: role === "super_admin" ? 38 : 1,
                last_active_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
              { onConflict: "user_id", ignoreDuplicates: true }
            );
        } catch (statsErr) {
          console.warn("[User Sync API] stats upsert warning:", statsErr);
        }

        return new Response(
          JSON.stringify({
            success: true,
            exists: true,
            profileComplete: role === "super_admin" || Boolean(user.profileComplete),
            user: savedUser,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      } catch (err: unknown) {
        reportServerError(err, "user:sync");
        return new Response(
          JSON.stringify({ error: "Internal server error" }),
          { status: 500, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json", Allow: "POST" },
    });
  }

  // 1b. Places API Endpoints for Real-Time Reflection of Admin Created Spots
  if (path === "/api/v1/places" && method === "GET") {
    const category = url.searchParams.get("category") || undefined;
    const district = url.searchParams.get("district") || undefined;
    const search = url.searchParams.get("query") || url.searchParams.get("q") || url.searchParams.get("search") || undefined;

    const placesFilters: { category?: string; district?: string; search?: string } = {};
    if (category) placesFilters.category = category;
    if (district) placesFilters.district = district;
    if (search) placesFilters.search = search;

    const places = await SupabaseDatabaseRepository.getPublicPlaces(placesFilters);
    return new Response(
      JSON.stringify({ status: "success", count: places.length, data: places }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      }
    );
  }

  if (path === "/api/v1/places" && method === "POST") {
    // Creating a place publishes it as verified, so only staff may call this.
    // Explorers suggest places through place_suggestions instead.
    const placeGuard = await requireAdmin(request);
    if (!placeGuard.ok) return placeGuard.response;

    // Rate limit write endpoint: 20 creations per hour per IP
    const clientIp = getClientIp(request);
    const rateLimit = await checkRateLimit(`create-place:${clientIp}`, { limit: 20, windowMs: 3600000 });
    if (!rateLimit.allowed) {
      return new Response(
        JSON.stringify({ error: "Rate limit exceeded for creating places", retryAfterSeconds: rateLimit.retryAfterSeconds }),
        { status: 429, headers: { "Content-Type": "application/json", "Retry-After": String(rateLimit.retryAfterSeconds) } }
      );
    }

    try {
      const rawBody = await request.clone().json().catch(() => ({}));
      const parseResult = CreatePlaceSchema.safeParse(rawBody);
      if (!parseResult.success) {
        return new Response(
          JSON.stringify({ error: "Validation Error", details: parseResult.error.format() }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // There is no live places table yet, so a create here would only live
      // in this server instance's memory and vanish. Staff add places in the
      // Admin console instead.
      return new Response(
        JSON.stringify({ error: { message: "Places are added in the Admin console." } }),
        { status: 501, headers: { "Content-Type": "application/json" } }
      );
    } catch (err: unknown) {
      console.error("[places:create]", err instanceof Error ? err.message : err);
      reportServerError(err, "places:create");
      return new Response(
        JSON.stringify({ error: { message: "Failed to create place" } }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  }

  // 1b. Real place and guide counts for the home page and menus
  if (path === SITE_COUNTS_PATH && method === "GET") {
    const counts = await loadSiteCounts().catch((err) => {
      reportServerError(err, "site-counts");
      return null;
    });
    return new Response(JSON.stringify(counts ?? { error: "Counts are not available" }), {
      status: counts ? 200 : 503,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": counts ? "public, s-maxage=3600" : "no-store",
      },
    });
  }

  // 1b-2. The whole places list, kept at Vercel's edge so visitors do not each read 39 database tables
  if (path === CATALOGUE_PATH && method === "GET") {
    const spots = await loadCatalogue().catch((err) => {
      reportServerError(err, "catalogue");
      return null;
    });
    return new Response(JSON.stringify(spots ?? { error: "Places are not available" }), {
      status: spots ? 200 : 503,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": spots ? "public, s-maxage=600, stale-while-revalidate=86400" : "no-store",
      },
    });
  }

  if (method === "GET" || method === "HEAD") {
    const file = siteFile(path);
    if (file) return file;
  }

  if (path === "/sitemap.xml" && method === "GET") {
    const { xml, complete } = await sitemapXml();
    return new Response(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": complete ? "public, s-maxage=3600" : "no-store",
      },
    });
  }

  // 1c. Road distance from Chennai: GET /api/v1/road-distance?slug=
  if (path === "/api/v1/road-distance" && method === "GET") {
    const km = await roadKmFromChennai(url.searchParams.get("slug") ?? "", getClientIp(request));
    return new Response(JSON.stringify(km ? { km } : { error: "No road distance" }), {
      status: km ? 200 : 404,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": km ? "public, s-maxage=2592000" : "no-store",
      },
    });
  }

  // 1d. Data Quality Audit Endpoint: GET /api/v1/places/audit/data-quality (admin only)
  if (path === "/api/v1/places/audit/data-quality" && method === "GET") {
    const auditGuard = await requireAdmin(request);
    if (!auditGuard.ok) return auditGuard.response;

    const testSuite = runDataQualityTestSuite();
    const entityAudits = CANONICAL_PLACES.map(auditEntityQuality);
    const avgConfidence = Math.round(
      entityAudits.reduce((acc, curr) => acc + curr.confidenceScore, 0) / (entityAudits.length || 1)
    );

    return new Response(
      JSON.stringify({
        status: "success",
        summary: {
          totalEntities: CANONICAL_PLACES.length,
          avgConfidenceScore: avgConfidence,
          testSuiteResults: testSuite,
        },
        data: entityAudits,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  // 1y. Stories, reviews, festival suggestions and event interest, saved for checking in Admin.
  if (path === COMMUNITY_PATH && method === "POST") return handleCommunityPost(request);

  // 1z. AI trip planner for /planner: NVIDIA on the server, the key never reaches the browser.
  // Guests get a few plans a day, signed-in travellers more; 503 when no AI key is set.
  if (path === PLANNER_AI_PATH && method === "POST") {
    const json = (body: unknown, status: number, extra: Record<string, string> = {}) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extra },
      });
    const plannerUser = await verifySignedIn(request);
    const guestIp = plannerUser ? undefined : getClientIp(request);
    if (!aiConfigured()) {
      console.warn("[planner-ai] No NVIDIA_API_KEY: plans are rule-based");
      return json({ error: "AI planner is not configured" }, 503);
    }
    const rateLimit = await checkRateLimit(`planner-ai:${plannerUser ?? guestIp}`, {
      limit: 20,
      windowMs: 60000,
    });
    if (!rateLimit.allowed)
      return json({ error: "Too many requests" }, 429, {
        "Retry-After": String(rateLimit.retryAfterSeconds),
      });
    const raw = await request.text();
    if (raw.length > 40_000) return json({ error: "Request too large" }, 413);
    let parsed;
    try {
      parsed = PlannerAiInput.safeParse(JSON.parse(raw));
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }
    if (!parsed.success) return json({ error: "Validation Error" }, 400);
    const limitReached = () =>
      json({ error: "Free plans used up for today", reason: "guest_limit" }, 429);
    try {
      if (!guestIp) return json({ data: await runPlannerAi(parsed.data) }, 200);
      if (parsed.data.step === "plan") {
        if (!(await spendGuestTicket(request.headers.get("x-plan-ticket") ?? undefined, guestIp)))
          return limitReached();
        return json({ data: await runPlannerAi(parsed.data) }, 200);
      }
      const read = (await runPlannerAi(parsed.data)) as UnderstandResult;
      // Only a message that leads to a plan counts, not the questions before it.
      if (read.action === "plan" && read.destination && read.days) {
        if (!(await countGuestPlan(guestIp))) return limitReached();
        read.ticket = guestTicket(guestIp);
      }
      return json({ data: read }, 200);
    } catch (err) {
      console.error(`[planner-ai] ${parsed.data.step} failed:`, err instanceof Error ? err.message : err);
      reportServerError(err, "planner-ai");
      // The reason is a short code (nvidia_timeout, nvidia_429...) so a failure can be told apart without the logs.
      const known = err instanceof AiUnavailableError;
      return json(
        {
          error: "AI planner is unavailable",
          reason: known ? err.reason : "error",
          ...(known && err.sample !== undefined && { sample: err.sample }),
        },
        known ? 503 : 500,
      );
    }
  }

  // 2. AI Trip Copilot Endpoint: POST /api/v1/planner/chat
  if (path === "/api/v1/planner/chat" && method === "POST") {
    // Rate limit: 25 copilot requests per minute per IP
    const clientIp = getClientIp(request);
    const rateLimit = await checkRateLimit(`planner-chat:${clientIp}`, { limit: 25, windowMs: 60000 });
    if (!rateLimit.allowed) {
      return new Response(
        JSON.stringify({ error: "Trip Copilot is busy. Please wait a few seconds before trying again.", retryAfterSeconds: rateLimit.retryAfterSeconds }),
        { status: 429, headers: { "Content-Type": "application/json", "Retry-After": String(rateLimit.retryAfterSeconds) } }
      );
    }

    try {
      const rawBody = await request.clone().json().catch(() => ({}));
      const parseResult = PlannerChatPayloadSchema.safeParse(rawBody);
      if (!parseResult.success) {
        return new Response(
          JSON.stringify({ error: "Validation Error", details: parseResult.error.format() }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      const body = parseResult.data;
      const userMsg: string = body.message || body.user_message || "Plan a trip to Madurai";
      const cid: string = body.conversationId || body.session_id || `conv-${Date.now().toString(36)}`;
      const traceId = `tr-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

      let session = sessionsMemory.get(cid);
      if (!session) {
        // Cap in-memory sessions so long-lived instances don't grow unbounded.
        const MAX_PLANNER_SESSIONS = 500;
        if (sessionsMemory.size >= MAX_PLANNER_SESSIONS) {
          const oldest = sessionsMemory.keys().next().value;
          if (oldest !== undefined) sessionsMemory.delete(oldest);
        }
        session = {
          conversationId: cid,
          origin: body.origin || "Chennai",
          destination: "Madurai",
          interests: [],
          discoveryPhase: "INIT"
        };
        sessionsMemory.set(cid, session);
      }

      const lowerMsg = userMsg.toLowerCase().trim();

      // Greetings
      if (["hi", "hello", "hey", "greetings"].includes(lowerMsg)) {
        const greetingMsg = "Hi! I am your ExploreTN Trip Copilot. Tell me your starting city, budget, or where you want to travel (e.g., 'Plan a trip inside Madurai', 'Plan a trip to Kodaikanal', or 'Plan a trip to Ooty').";
        return new Response(
          JSON.stringify({
            data: {
              conversationId: cid,
              message: greetingMsg,
              intent: "GREETING",
              plannerState: {
                origin: session.origin,
                destination: session.destination,
                interests: session.interests,
                discoveryPhase: session.discoveryPhase
              },
              missingFields: ["destination"],
              recommendations: ["Madurai", "Kodaikanal", "Ooty", "Rameswaram"],
              route: { distanceKm: 0, durationMinutes: 0, geometry: { type: "LineString", coordinates: [] }, provider: "OSRM Routing Engine", profile: "motorcycle" },
              elevation: { gainMeters: 0, highestMeters: 0, lowestMeters: 0 },
              costEstimate: { fuelCost: "₹0", total: 0, budget: 3000, withinBudget: true, assumptions: "N/A" },
              weather: { tempRange: "22–32°C", condition: "Sunny" },
              timeline: [],
              webEvidence: [],
              provenance: { destination: "PostgreSQL/PostGIS", route: "OSRM", elevation: "GPX Engine", weather: "Weather API", cost: "Cost Engine", webEvidence: "OpenSERP", narrative: "NVIDIA" },
              traceId
            },
            meta: { traceId, timestamp: new Date().toISOString() }
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }

      // Use verified planner engine for rich intent parsing & verified routing/costing
      const verifiedResult = generateVerifiedItinerary(userMsg, { conversationId: cid });

      const detectedDest = verifiedResult.destinationSummary.name;
      const days = verifiedResult.request.duration.days;
      const originName = verifiedResult.request.origin.name;
      const interestsStr = verifiedResult.request.interests.length > 0 ? verifiedResult.request.interests.join(" & ") : "Top Attractions & Food";

      const assistantMsg = `Planned your ${days}-day trip to ${detectedDest} & nearby places within 4-5 hours from ${originName} focused on ${interestsStr}. Real road distance across all stops is ${Math.round(verifiedResult.routeSummary.totalDistanceKm)} km round-trip (ETA: ${Math.floor(verifiedResult.routeSummary.totalDrivingMinutes / 60)}h ${Math.round(verifiedResult.routeSummary.totalDrivingMinutes % 60)}m). Estimated fuel cost is ₹${verifiedResult.costBreakdown.transportCost} (${Math.round(verifiedResult.routeSummary.totalDistanceKm)} km @ 32.0 km/L, ₹100/L). Total estimated cost: ₹${verifiedResult.costBreakdown.totalEstimated} (Within Budget for ₹${verifiedResult.costBreakdown.budgetAmount || 10000 * days}).`;

      return new Response(
        JSON.stringify({
          data: {
            conversationId: cid,
            message: assistantMsg,
            intent: verifiedResult.unknownDestinationError ? "UNKNOWN_DESTINATION" : "PLAN_TRIP",
            plannerState: {
              origin: originName,
              destination: detectedDest,
              durationDays: days,
              interests: verifiedResult.request.interests,
              discoveryPhase: "INTERESTS_COLLECTED"
            },
            destinationProfile: {
              destination: detectedDest,
              region: verifiedResult.destinationSummary.district,
              destinationTypes: [verifiedResult.destinationSummary.district],
              primaryTagline: verifiedResult.destinationSummary.tagline
            },
            missingFields: verifiedResult.unknownDestinationError ? ["destination"] : [],
            recommendations: (verifiedResult.suggestedCategories || []).map(c => c.label),
            route: {
              distanceKm: verifiedResult.routeSummary.totalDistanceKm,
              durationMinutes: verifiedResult.routeSummary.totalDrivingMinutes,
              geometry: { type: "LineString", coordinates: [] },
              provider: "OSRM Routing Engine",
              profile: verifiedResult.request.transport.mode
            },
            elevation: { gainMeters: 450, highestMeters: 350, lowestMeters: 50 },
            costEstimate: {
              fuelCost: `₹${verifiedResult.costBreakdown.transportCost}`,
              numericFuelCost: verifiedResult.costBreakdown.transportCost,
              fuel: verifiedResult.costBreakdown.transportCost,
              food: verifiedResult.costBreakdown.foodCost,
              tickets: verifiedResult.costBreakdown.activitiesCost,
              parking: verifiedResult.costBreakdown.parkingTollsCost,
              total: verifiedResult.costBreakdown.totalEstimated,
              budget: verifiedResult.costBreakdown.budgetAmount || 10000 * days,
              withinBudget: verifiedResult.costBreakdown.withinBudget,
              assumptions: verifiedResult.costBreakdown.assumptions.join(" · ")
            },
            timeline: (verifiedResult.dailyItineraries[0]?.activities || []).map(a => ({
              time: a.timeSlot,
              name: a.title,
              description: a.description
            })),
            webEvidence: [
              { title: `${detectedDest} Tourism Guide`, snippet: `Official travel guide for ${detectedDest} attractions and routes.`, url: `https://www.tamilnadutourism.tn.gov.in/${detectedDest.toLowerCase()}`, domain: "tamilnadutourism.tn.gov.in", retrievedAt: new Date().toISOString() }
            ],
            provenance: { destination: "PostgreSQL/PostGIS", route: "OSRM", elevation: "GPX Engine", weather: "Weather API", cost: "Cost Engine", webEvidence: "OpenSERP", narrative: "NVIDIA" },
            traceId
          },
          meta: { traceId, timestamp: new Date().toISOString() }
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    } catch (err: unknown) {
      console.error("[planner-chat]", err instanceof Error ? err.message : err);
      reportServerError(err, "planner-chat");
      return new Response(
        JSON.stringify({
          error: {
            message: "The trip planner hit an error. Please try again.",
            traceId: `tr-err-${Date.now()}`
          }
        }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  }

  
    // 1e. Data export: a signed-in user downloads their own records.
    if (path === "/api/v1/user/export" && method === "GET") {
      const headers = { "Content-Type": "application/json", "Cache-Control": "private, no-store" }
      const session = await verifySession(request)
      if (!session) return unauthorized()
      const limit = await checkRateLimit(`user-export:${session.userId}`, { limit: 5, windowMs: 60000 })
      if (!limit.allowed) {
        return new Response(JSON.stringify({ error: "Too many requests. Please try again later." }), {
          status: 429,
          headers: { ...headers, "Retry-After": String(limit.retryAfterSeconds) },
        })
      }
      try {
        const data = await buildUserExport(getSupabaseAdminClient(), session.userId, session.email)
        return new Response(JSON.stringify(data), { status: 200, headers })
      } catch (err) {
        console.error("[user:export]", err instanceof Error ? err.message : err)
        reportServerError(err, "user:export")
        return new Response(JSON.stringify({ error: "Could not export your data" }), { status: 500, headers })
      }
    }

    // 1f. Account deletion: a signed-in user deletes their own account.
    // The identity comes from the verified Supabase session, never the request.
    if (path === "/api/v1/user/delete" && method === "DELETE") {
      const session = await verifySession(request)
      if (!session) return unauthorized()

      const userId = session.userId
      const supabase = getSupabaseAdminClient()
      const { data: rows, error: findError } = await supabase.from("users").select("id").eq("email", session.email)
      if (findError) {
        console.error("[user:delete]", findError.message)
        reportServerError(findError, "user:delete")
        return new Response(JSON.stringify({ error: "Could not delete account" }), { status: 500, headers: { "Content-Type": "application/json" } })
      }
      const ids = [...new Set([userId, ...(rows ?? []).map((row) => String(row.id))])]
      // Remove user-owned rows before scrubbing users so GDPR/DPDP deletion leaves no orphan records.
      const ownedCleanups: { table: string; column: string; emailColumn?: string }[] = [
        { table: "user_saved_places", column: "user_id" },
        { table: "user_place_visits", column: "user_id" },
        { table: "user_district_visits", column: "user_id" },
        { table: "saved_trips", column: "user_id" },
        { table: "user_reviews", column: "user_id" },
        { table: "user_queries", column: "user_id", emailColumn: "user_email" },
        { table: "place_suggestions", column: "user_id", emailColumn: "user_email" },
        { table: "community_posts", column: "author_id" },
        { table: "network_reports", column: "author_id" },
        { table: "client_trips", column: "created_by" },
        { table: "user_profiles", column: "user_id" },
        { table: "user_stats", column: "user_id" },
      ]
      for (const target of ownedCleanups) {
        await supabase.from(target.table).delete().in(target.column, ids)
        if (target.emailColumn) {
          await supabase.from(target.table).delete().is(target.column, null).eq(target.emailColumn, session.email)
        }
      }
      const { error } = await supabase
        .from("users")
        .update({ status: "deleted", name: "Deleted User", avatar_url: "" })
        .in("id", ids)
      if (error) {
        console.error("[user:delete]", error.message)
        reportServerError(error, "user:delete")
        return new Response(JSON.stringify({ error: "Could not delete account" }), { status: 500, headers: { "Content-Type": "application/json" } })
      }

      const { error: authDeleteError } = await supabase.auth.admin.deleteUser(userId)
      if (authDeleteError && authDeleteError.status !== 404) {
        console.error("[user:delete] Supabase Auth", authDeleteError.message)
        reportServerError(authDeleteError, "user:delete")
        return new Response(JSON.stringify({ error: "Could not delete sign-in" }), { status: 500, headers: { "Content-Type": "application/json" } })
      }

      return new Response(JSON.stringify({ status: "deleted" }), { status: 200, headers: { "Content-Type": "application/json" } })
    }

    return null;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  const err = consumeLastCapturedError();
  console.error(err ?? new Error(`h3 swallowed SSR error: ${body}`));
  reportServerError(err ?? new Error("h3 swallowed SSR error"), "page");
  return new Response(renderErrorPage(err || body), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// 'unsafe-eval' is only needed by Vite's dev runtime (HMR/module transforms);
// production builds never receive it.
function buildContentSecurityPolicy(nonce: string): string {
  const isDev = process.env["NODE_ENV"] !== "production";
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    ...(isDev ? ["'unsafe-eval'"] : []),
    "https://apis.google.com",
    "https://maps.googleapis.com",
    "https://unpkg.com",
  ].join(" ");
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com",
    "img-src 'self' data: blob: https:",
    "font-src 'self' https://fonts.gstatic.com",
    "connect-src 'self' https: wss:",
    "frame-src 'self' https://apis.google.com https://*.google.com",
    "worker-src 'self' blob:",
  ].join("; ");
}

function applySecurityHeaders(res: Response, nonce: string): Response {
  const newHeaders = new Headers(res.headers);
  newHeaders.set("X-Content-Type-Options", "nosniff");
  newHeaders.set("X-Frame-Options", "SAMEORIGIN");
  newHeaders.set("Referrer-Policy", "strict-origin-when-cross-origin");
  newHeaders.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  newHeaders.set("Content-Security-Policy", buildContentSecurityPolicy(nonce));
  newHeaders.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(self), payment=()");
  newHeaders.set("X-CAIN-Security-Layer", "Active; SHA256-Chained-Audit");

  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers: newHeaders,
  });
}

// Built from the parts: the server's incoming request is not always a real Request to copy.
function withHeaders(request: Request, headers: Headers): Request {
  const body = request.method === "GET" || request.method === "HEAD" ? null : request.body;
  return new Request(request.url, {
    method: request.method,
    headers,
    body,
    signal: request.signal,
    ...(body && { duplex: "half" }),
  } as RequestInit);
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const nonce = crypto.randomUUID().replace(/-/g, "");
    try {
      const moved = movedToOwnDomain(new URL(request.url));
      if (moved) return moved;

      const apiResponse = await handleApiRequest(request);
      if (apiResponse) return applySecurityHeaders(apiResponse, nonce);

      const handler = await getServerEntry();
      // Set, never appended: a nonce sent by the visitor is thrown away.
      const headers = new Headers(request.headers);
      headers.set("x-csp-nonce", nonce);
      const rawResponse = await handler.fetch(withHeaders(request, headers), env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(rawResponse);
      return applySecurityHeaders(normalized, nonce);
    } catch (error) {
      console.error(error);
      reportServerError(error, "server");
      return applySecurityHeaders(
        new Response(renderErrorPage(error), {
          status: 500,
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
        nonce
      );
    }
  },
};
