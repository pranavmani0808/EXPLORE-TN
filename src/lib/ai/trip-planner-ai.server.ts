/**
 * The AI side of /planner. Two steps, both answered by Gemini on the server:
 *  - understand: read the chat and say where, how many days, what they like, and what to reply.
 *  - plan: pick stops for each day, only from the real catalogue places the browser sends.
 * The browser checks every answer against its own data and falls back to the rule-based planner.
 */
import { z } from "zod";
import { generateJson } from "./gemini.server";
import { INTEREST_KEYS, MAX_AI_DAYS, MAX_STOPS_PER_DAY } from "./trip-planner-ai.shared";

const text = (max: number) => z.string().trim().max(max);

const UnderstandInput = z.object({
  step: z.literal("understand"),
  messages: z
    .array(z.object({ from: z.enum(["user", "planner"]), text: text(600) }))
    .min(1)
    .max(12),
  current: z
    .object({
      destination: text(80).optional(),
      days: z.number().int().min(1).max(MAX_AI_DAYS).optional(),
      interests: z.array(text(20)).max(14).default([]),
      wishes: text(200).optional(),
    })
    .default({ interests: [] }),
});

const PlanInput = z.object({
  step: z.literal("plan"),
  request: text(600),
  destination: text(80),
  days: z.number().int().min(1).max(MAX_AI_DAYS),
  interests: z.array(text(20)).max(14).default([]),
  wishes: text(200).optional(),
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

const UNDERSTAND_SCHEMA = {
  type: "OBJECT",
  properties: {
    action: { type: "STRING", enum: ["plan", "ask", "chat"] },
    destination: { type: "STRING", nullable: true },
    days: { type: "INTEGER", nullable: true },
    interests: { type: "ARRAY", items: { type: "STRING", enum: [...INTEREST_KEYS] } },
    wishes: { type: "STRING" },
    reply: { type: "STRING" },
  },
  required: ["action", "destination", "days", "interests", "wishes", "reply"],
};

export type UnderstandResult = {
  action: "plan" | "ask" | "chat";
  destination: string | null;
  days: number | null;
  interests: string[];
  wishes: string;
  reply: string;
};

async function understand(input: z.infer<typeof UnderstandInput>): Promise<UnderstandResult> {
  const { current } = input;
  const chat = input.messages.map((m) => `${m.from === "user" ? "Traveller" : "Planner"}: ${m.text}`);
  const out = await generateJson<UnderstandResult>({
    system: `${SCOPE}
Read the chat and fill the fields for the trip the traveller wants now.
- destination: one town, district or attraction as it is usually written in English (for "near Madurai" write "Madurai"). If they describe a kind of trip but name no place, choose one fitting place in Tamil Nadu and say in the reply why you chose it. Keep the current destination when they do not change it. null when unknown.
- days: 1 to ${MAX_AI_DAYS}. A weekend is 2, "3 nights" is 4. Keep the current number when they do not change it. null when unknown.
- interests: only these keys, for what they asked to see: ${INTEREST_KEYS.join(", ")}. "food" or "shopping" is market. Empty when they named nothing.
- wishes: a few words on the mood or needs (for example "romantic, sunsets, quiet" or "with kids, little walking"), keeping earlier wishes unless they change them. Empty if none.
- action: "plan" when destination and days are known and the last message asks for a trip or a change to it; "ask" when the destination or days are still missing; "chat" for a question that does not change the trip.
- reply: one or two sentences. For "ask", ask for what is missing. For "plan", say what you are planning. For "chat", answer briefly if it is about travel in South India, otherwise say you can only help plan trips here.`,
    prompt: `Current trip: ${JSON.stringify({
      destination: current.destination ?? null,
      days: current.days ?? null,
      interests: current.interests,
      wishes: current.wishes ?? "",
    })}

Chat so far (the last line is the newest):
${chat.join("\n")}`,
    schema: UNDERSTAND_SCHEMA,
    temperature: 0.3,
  });
  return {
    action: ["plan", "ask", "chat"].includes(out.action) ? out.action : "ask",
    destination: typeof out.destination === "string" && out.destination.trim() ? out.destination.trim().slice(0, 80) : null,
    days:
      typeof out.days === "number" && out.days >= 1
        ? Math.min(MAX_AI_DAYS, Math.round(out.days))
        : null,
    interests: (out.interests ?? []).filter((i) => (INTEREST_KEYS as readonly string[]).includes(i)),
    wishes: String(out.wishes ?? "").slice(0, 200),
    reply: String(out.reply ?? "").slice(0, 600),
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

export type PlanResult = {
  summary: string;
  days: { title: string; stops: { id: string; note: string }[] }[];
};

async function plan(input: z.infer<typeof PlanInput>): Promise<PlanResult> {
  const out = await generateJson<PlanResult>({
    system: `${SCOPE}
Build a day by day plan using ONLY the places in the list, by their id. Rules:
- Exactly ${input.days} days. Up to ${MAX_STOPS_PER_DAY} stops a day, in visiting order: morning, afternoon, evening. Fewer is fine when the list is short or the request asks for a slow trip.
- Use each id at most once. Never add a place that is not in the list.
- Put places close to each other on the same day. "km" is the distance from the destination centre.
- Put what the traveller asked for first, and suit the mood (for example sunset viewpoints or lakes in the evening for a romantic trip, easy places for children or elders).
- Do not put a place that closes before 5 PM in the evening slot. Avoid "market" places unless they asked for food or shopping, and then at most one a day.
- title: a short theme for the day, like "Lakes and a sunset viewpoint".
- note: one short sentence on why this stop fits this traveller, using only facts in the list.
- summary: two sentences for the chat about the plan as a whole.`,
    prompt: `Request: ${input.request}
Destination: ${input.destination}
Days: ${input.days}
Interests: ${input.interests.join(", ") || "none given"}
Mood and needs: ${input.wishes || "none given"}

Places (JSON lines):
${input.places.map((p) => JSON.stringify(p)).join("\n")}`,
    schema: PLAN_SCHEMA,
    temperature: 0.5,
  });
  const known = new Set(input.places.map((p) => p.id));
  const used = new Set<string>();
  const days = (out.days ?? []).slice(0, input.days).map((d) => ({
    title: String(d.title ?? "").slice(0, 80),
    stops: (d.stops ?? [])
      .filter((s) => known.has(s.id) && !used.has(s.id) && used.add(s.id))
      .slice(0, MAX_STOPS_PER_DAY)
      .map((s) => ({ id: s.id, note: String(s.note ?? "").slice(0, 200) })),
  }));
  while (days.length < input.days) days.push({ title: "", stops: [] });
  return { summary: String(out.summary ?? "").slice(0, 600), days };
}

export function runPlannerAi(input: PlannerAiInput) {
  return input.step === "understand" ? understand(input) : plan(input);
}
