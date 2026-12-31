/**
 * The AI side of /planner. Two steps, both answered by the NVIDIA-hosted model on the server:
 *  - understand: read the chat and say where, how many days, what they like, and what to reply.
 *  - plan: pick stops for each day, only from the real catalogue places the browser sends.
 * The browser checks every answer against its own data and falls back to src/lib/rule-planner.ts.
 */
import { z } from "zod";
import { generateJson } from "./llm.server";
import {
  INTEREST_KEYS,
  MAX_AI_DAYS,
  MAX_PLACES,
  MAX_STOPS_PER_DAY,
  type PlanResult,
  type UnderstandResult,
} from "./trip-planner-ai.shared";

const text = (max: number) => z.string().trim().max(max);

const UnderstandInput = z.object({
  step: z.literal("understand"),
  lang: z.enum(["en", "ta"]).optional(),
  messages: z
    .array(z.object({ from: z.enum(["user", "planner"]), text: text(600) }))
    .min(1)
    .max(12),
  current: z
    .object({
      destination: text(80).optional(),
      days: z.number().int().min(1).max(MAX_AI_DAYS).optional(),
      interests: z.array(text(20)).max(16).default([]),
      wishes: text(200).optional(),
      origin: text(80).optional(),
      stops: z.array(text(80)).max(3).default([]),
      places: z.array(text(80)).max(MAX_PLACES).default([]),
    })
    .default({ interests: [], stops: [], places: [] }),
});

const PlanInput = z.object({
  step: z.literal("plan"),
  lang: z.enum(["en", "ta"]).optional(),
  request: text(600),
  destination: text(80),
  days: z.number().int().min(1).max(MAX_AI_DAYS),
  interests: z.array(text(20)).max(16).default([]),
  wishes: text(200).optional(),
  /** Ids in the plan they already have, so "a different plan" can pick other places. */
  previous: z.array(text(160)).max(40).default([]),
  places: z
    .array(
      z.object({
        id: text(160),
        name: text(120),
        category: text(30),
        km: z.number().min(0).max(1000),
        hours: text(80).optional(),
        about: text(200).optional(),
      }),
    )
    .min(1)
    .max(60),
});

export const PlannerAiInput = z.discriminatedUnion("step", [UnderstandInput, PlanInput]);
export type PlannerAiInput = z.infer<typeof PlannerAiInput>;

const SCOPE =
  "You are the trip planner of ExploreTN, a travel site for Tamil Nadu and nearby places in Kerala, Karnataka, Andhra Pradesh and Puducherry. Write short, warm, plain English. Never invent prices, fees, opening hours or phone numbers.";

/** For a visitor who reads the site in Tamil. */
const TAMIL =
  " The visitor reads the site in Tamil, so use simple, correct Tamil in Tamil script instead of English for the text they read.";

const UNDERSTAND_SCHEMA = {
  type: "OBJECT",
  properties: {
    action: { type: "STRING", enum: ["plan", "ask", "chat"] },
    destination: { type: "STRING", nullable: true },
    days: { type: "INTEGER", nullable: true },
    interests: { type: "ARRAY", items: { type: "STRING", enum: [...INTEREST_KEYS] } },
    wishes: { type: "STRING" },
    origin: { type: "STRING", nullable: true },
    stops: { type: "ARRAY", items: { type: "STRING" } },
    places: { type: "ARRAY", items: { type: "STRING" } },
    reply: { type: "STRING" },
    tip: { type: "STRING" },
  },
  required: [
    "action",
    "destination",
    "days",
    "interests",
    "wishes",
    "origin",
    "stops",
    "places",
    "reply",
    "tip",
  ],
};

async function understand(input: z.infer<typeof UnderstandInput>): Promise<UnderstandResult> {
  const { current } = input;
  const chat = input.messages.map(
    (m) => `${m.from === "user" ? "Traveller" : "Planner"}: ${m.text}`,
  );
  const out = await generateJson<UnderstandResult>({
    system: `${SCOPE}${input.lang === "ta" ? `${TAMIL} Write "reply" and "tip" in Tamil. Every other field stays in English, town names too.` : ""}
Read the chat and fill the fields for the trip the traveller wants now.
- destination: one town, district or attraction as it is usually written in English (for "near Madurai" write "Madurai"). If they describe a kind of trip but name no place, choose one fitting place in Tamil Nadu and say in the reply why you chose it. Keep the current destination when they do not change it. null when unknown.
- days: 1 to ${MAX_AI_DAYS}. A weekend is 2, "3 nights" is 4. Keep the current number when they do not change it. When they name a place but no length, pick a sensible length yourself (1 for a nearby town, 2 or 3 for most trips, more for a long drive) and say in the reply that they can change it.
- interests: only these keys, for what they asked to see: ${INTEREST_KEYS.join(", ")}. "food" or "shopping" is market. "worship" is temple, church and mosque. Empty when they named nothing.
- wishes: a few words on the mood or needs (for example "romantic, sunsets, quiet", "with kids, little walking", "solo", "budget 5000 rupees" or "rainy weather"), keeping earlier wishes unless they change them. Empty if none.
- origin: the town they start from when they say so ("from Chennai" gives "Chennai"), keeping the current one unless they change it. null when not said.
- stops: towns they want to stop at on the way, in order (for example "rest stop at Madurai" gives ["Madurai"]), at most 3, keeping the current ones unless they change them. Empty if none. Never the destination itself. Only towns at least 30 km away from the destination: a sight in or next to the destination (like Dhanushkodi for Rameswaram, or the Shore Temple for Mahabalipuram) is not a stop, put it in wishes (for example "Dhanushkodi on day 1").
- places: other towns where they want to spend time sightseeing on the same trip, in the order they visit them, before the destination, at most ${MAX_PLACES}. "Madurai and Rameswaram" gives places ["Madurai"] and destination "Rameswaram". For a tour of a region or a theme across many towns (for example "a 10 day Tamil Nadu tour" or "the best beaches in Tamil Nadu"), choose the towns yourself in a sensible driving order, with the last as the destination, and say in the reply which towns you chose. Keep the current ones unless they change them; empty for a trip to one place. Never the origin or the destination itself, and never a rest stop.
- origin: never a sight in or next to the destination.
- days: the whole trip as they said it, travel days included ("a 5 day trip from Chennai" is 5). The planner puts the drive there on day 1 and the drive home on the last evening.
- If the start and the destination are the same town, set destination to null, action "ask", and say in the reply that the start and the destination are the same and ask where they want to go.
- If the destination is not a real place (for example "XYZ123"), set destination to null, action "ask", and ask for a real town or attraction.
- action: "plan" when the destination is known and the last message asks for a trip or a change to it (including "a different plan"); "ask" only when the destination is still missing; "chat" for a question that does not change the trip. A message that names a destination and a length (such as "Chennai to Ooty, 4 days, how far is it?") is "plan", even with a question in it.
- reply: one to three sentences. For "ask", ask for what is missing. For "chat", answer briefly if it is about travel in South India, otherwise say you can only help plan trips here. For "plan", say what you are planning. Never state road distances or driving times yourself: the plan works them out from the map, so say the plan will show the distance and drive time.
- tip: for "plan", one or two practical sentences that fit their needs. For a budget, split it roughly across travel, stays and food for their group (when they start from another town they drive, so count fuel and tolls, not buses) and say if it is tight. For families, kid-friendly and safe choices; for solo travellers, safety and staying connected; for rain, covered places and careful driving. Empty when they gave no such need.`,
    prompt: `Current trip: ${JSON.stringify({
      destination: current.destination ?? null,
      days: current.days ?? null,
      interests: current.interests,
      wishes: current.wishes ?? "",
      origin: current.origin ?? null,
      stops: current.stops,
      places: current.places,
    })}

Chat so far (the last line is the newest):
${chat.join("\n")}`,
    schema: UNDERSTAND_SCHEMA,
    temperature: 0.3,
  });
  return {
    action: ["plan", "ask", "chat"].includes(out.action) ? out.action : "ask",
    destination:
      typeof out.destination === "string" && out.destination.trim()
        ? out.destination.trim().slice(0, 80)
        : null,
    days:
      // Some models write the number as text.
      Number(out.days) >= 1 ? Math.min(MAX_AI_DAYS, Math.round(Number(out.days))) : null,
    interests: (Array.isArray(out.interests) ? out.interests : []).filter((i) =>
      (INTEREST_KEYS as readonly string[]).includes(i),
    ),
    wishes: String(out.wishes ?? "").slice(0, 200),
    origin:
      typeof out.origin === "string" && out.origin.trim() ? out.origin.trim().slice(0, 80) : null,
    stops: (Array.isArray(out.stops) ? out.stops : [])
      .map((x) =>
        String(x ?? "")
          .trim()
          .slice(0, 80),
      )
      .filter(Boolean)
      .slice(0, 3),
    places: (Array.isArray(out.places) ? out.places : [])
      .map((x) =>
        String(x ?? "")
          .trim()
          .slice(0, 80),
      )
      .filter(Boolean)
      .slice(0, MAX_PLACES),
    reply: String(out.reply ?? "").slice(0, 600),
    tip: String(out.tip ?? "").slice(0, 300),
  };
}

const PLAN_SCHEMA = {
  type: "OBJECT",
  properties: {
    summary: { type: "STRING" },
    days: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING" },
          stops: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: { id: { type: "STRING" }, note: { type: "STRING" } },
              required: ["id", "note"],
            },
          },
        },
        required: ["title", "stops"],
      },
    },
  },
  required: ["summary", "days"],
};

async function plan(input: z.infer<typeof PlanInput>): Promise<PlanResult> {
  const out = await generateJson<PlanResult>({
    system: `${SCOPE}${input.lang === "ta" ? `${TAMIL} Write "summary", "title" and "note" in Tamil.` : ""}
Build a day by day plan using ONLY the places in the list, by their id. Rules:
- Exactly ${input.days} days. Up to ${MAX_STOPS_PER_DAY} stops a day, in visiting order: morning, afternoon, evening. Fewer is fine when the list is short or the request asks for a slow trip.
- Use each id at most once. Never add a place that is not in the list.
- Put places close to each other on the same day. "km" is the distance from the destination centre.
- Put what the traveller asked for first, and suit the mood (for example sunset viewpoints or lakes in the evening for a romantic trip, easy places for children or elders).
- Do not put a place that closes before 5 PM in the evening slot. Avoid "market" places unless they asked for food or shopping, and then at most one a day.
- title: a short theme for the day, like "Lakes and a sunset viewpoint".
- note: one sentence of at most 12 words on why this stop fits this traveller, using only facts in the list.
- If the request asks for a different, new or other plan, choose places that are not in "Previous plan" wherever the list allows.
- If the request says a place is closed or unavailable, leave it out and say so in the summary.
- "Days" counts only the days at the destination; the app adds any drive to and from it.
- The request may name other towns of a longer trip: plan only the destination; the app plans the other towns separately.
- summary: two sentences for the chat about the places and the feel of the plan. Do not mention how many days it is, or any drive or travel to and from the destination: the app writes that part. Never mention the list, the data or what is missing from it; if few places fit, just describe the ones you chose.`,
    prompt: `Request: ${input.request}
Destination: ${input.destination}
Days: ${input.days}
Interests: ${input.interests.join(", ") || "none given"}
Mood and needs: ${input.wishes || "none given"}
Previous plan: ${input.previous.join(", ") || "none"}

Places (JSON lines):
${input.places.map((p) => JSON.stringify(p)).join("\n")}`,
    schema: PLAN_SCHEMA,
    temperature: 0.5,
    // Plans of 2 or 3 days are long answers and often need more than the usual 25 seconds.
    timeoutMs: 45_000,
  });
  const known = new Set(input.places.map((p) => p.id));
  const used = new Set<string>();
  const days = (Array.isArray(out.days) ? out.days : []).slice(0, input.days).map((d) => ({
    title: String(d?.title ?? "").slice(0, 80),
    stops: (Array.isArray(d?.stops) ? d.stops : [])
      .map((s) => ({ id: String(s?.id ?? ""), note: String(s?.note ?? "").slice(0, 200) }))
      .filter((s) => known.has(s.id) && !used.has(s.id) && used.add(s.id))
      .slice(0, MAX_STOPS_PER_DAY),
  }));
  while (days.length < input.days) days.push({ title: "", stops: [] });
  return { summary: String(out.summary ?? "").slice(0, 600), days };
}

export function runPlannerAi(input: PlannerAiInput) {
  return input.step === "understand" ? understand(input) : plan(input);
}
