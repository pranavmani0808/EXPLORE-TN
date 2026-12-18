/**
 * Server-only Gemini client. The key is read from GEMINI_API_KEY on the server and never sent to
 * the browser. Optional GEMINI_MODEL picks another model; GEMINI_BASE_URL is for tests.
 */

const DEFAULT_MODEL = "gemini-3.8-flash";
// Used once when the configured model is gone (404), so a retired model name does not break the planner.
const BACKUP_MODEL = "gemini-flash-latest";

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
          signal: AbortSignal.timeout(opts.timeoutMs ?? 40_000),
        },
      );
    } catch (err) {
      const timedOut = err instanceof Error && /timeout|abort/i.test(`${err.name} ${err.message}`);
      throw new AiUnavailableError(
        timedOut ? `Gemini did not answer within ${(opts.timeoutMs ?? 40_000) / 1000}s` : `Could not reach Gemini: ${err}`,
        timedOut ? "timeout" : "network",
      );
    }
  };

  let model = configured;
  let res = await call(model);
  if (res.status === 404 && model !== BACKUP_MODEL) res = await call((model = BACKUP_MODEL));
  // A model that does not know thinking levels answers 400; ask again without it.
  if (res.status === 400) res = await call(model, false);
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    throw new AiUnavailableError(`Gemini answered ${res.status}: ${detail}`, `gemini_${res.status}`);
  }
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
