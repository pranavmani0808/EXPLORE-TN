/**
 * Server-only Gemini client. The key is read from GEMINI_API_KEY on the server and never sent to
 * the browser. Optional GEMINI_MODEL picks another model; GEMINI_BASE_URL is for tests.
 */

const DEFAULT_MODEL = "gemini-3.8-flash";
// Tried in order when the model before is busy (429/503), slow, gone (404) or failing (5xx).
// Gemini 3.8 Flash often answers 503 "high demand"; lighter models are usually free.
// Measured Dec 18: 3.8 Flash mostly 503, 3.6 Flash often slower than 15 s, 3.5 Flash-Lite answers.
const FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-flash-latest"];
// A model that was busy or slow is skipped for a while, so every chat message does not wait on it again.
const COOLDOWN_MS = 5 * 60_000;
const coolingUntil = new Map<string, number>();
const PER_MODEL_TIMEOUT_MS = 15_000;

export class AiUnavailableError extends Error {
  /** A short code that is safe to show in the API response, e.g. "timeout" or "gemini_403". */
  constructor(
    message: string,
    readonly reason = "unavailable",
  ) {
    super(message);
  }
}

export const aiConfigured = () => Boolean(process.env["GEMINI_API_KEY"]);

/** Asks Gemini for JSON that follows `schema` (an OpenAPI-style schema) and returns it parsed. */
export async function generateJson<T>(opts: {
  system: string;
  prompt: string;
  schema: Record<string, unknown>;
  temperature?: number;
  timeoutMs?: number;
}): Promise<T> {
  const key = process.env["GEMINI_API_KEY"];
  if (!key) throw new AiUnavailableError("GEMINI_API_KEY is not set", "not_configured");
  const configured = process.env["GEMINI_MODEL"]?.trim() || DEFAULT_MODEL;

  const request = (model: string, lowThinking: boolean) =>
    JSON.stringify({
      systemInstruction: { parts: [{ text: opts.system }] },
      contents: [{ role: "user", parts: [{ text: opts.prompt }] }],
      generationConfig: {
        temperature: opts.temperature ?? 0.6,
        responseMimeType: "application/json",
        responseSchema: opts.schema,
        // Gemini 3 models think at "medium" by default, which is slow for a chat. Low is plenty here.
        ...(lowThinking && { thinkingConfig: { thinkingLevel: "low" } }),
      },
    });

  const call = async (model: string, lowThinking = true) => {
    try {
      return await fetch(
        `${process.env["GEMINI_BASE_URL"] || "https://generativelanguage.googleapis.com"}/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: request(model, lowThinking),
          signal: AbortSignal.timeout(opts.timeoutMs ?? PER_MODEL_TIMEOUT_MS),
        },
      );
    } catch (err) {
      const timedOut = err instanceof Error && /timeout|abort/i.test(`${err.name} ${err.message}`);
      throw new AiUnavailableError(
        timedOut ? `Gemini did not answer within ${(opts.timeoutMs ?? PER_MODEL_TIMEOUT_MS) / 1000}s` : `Could not reach Gemini: ${err}`,
        timedOut ? "timeout" : "network",
      );
    }
  };

  const all = [configured, ...FALLBACK_MODELS.filter((m) => m !== configured)];
  const ready = all.filter((m) => (coolingUntil.get(m) ?? 0) < Date.now());
  // If every model is cooling down, try them all anyway.
  const models = ready.length ? ready : all;
  let res: Response | undefined;
  let last: AiUnavailableError | undefined;
  // Stop trying more models after 45 s, so the browser (60 s) still gets an answer to fall back on.
  const deadline = Date.now() + 45_000;
  for (const model of models) {
    if (Date.now() > deadline) break;
    try {
      res = await call(model);
      // A model that does not know thinking levels answers 400; ask again without it.
      if (res.status === 400) res = await call(model, false);
    } catch (err) {
      // Timeout or network trouble: try the next model.
      last = err instanceof AiUnavailableError ? err : new AiUnavailableError(String(err));
      coolingUntil.set(model, Date.now() + COOLDOWN_MS);
      res = undefined;
      continue;
    }
    if (res.ok) {
      coolingUntil.delete(model);
      break;
    }
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    last = new AiUnavailableError(`Gemini ${model} answered ${res.status}: ${detail}`, `gemini_${res.status}`);
    console.warn("[gemini]", last.message);
    // A bad key or a blocked request fails on every model the same way.
    if (res.status === 400 || res.status === 401 || res.status === 403) throw last;
    coolingUntil.set(model, Date.now() + COOLDOWN_MS);
    res = undefined;
  }
  if (!res) throw last ?? new AiUnavailableError("No Gemini model answered");
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new AiUnavailableError("Gemini did not return JSON", "bad_json");
  }
}
