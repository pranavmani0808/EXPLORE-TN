/**
 * Server-only client for models hosted on NVIDIA's API (OpenAI-compatible chat completions).
 * The key is read from NVIDIA_API_KEY on the server and never sent to the browser.
 * Optional NVIDIA_MODEL picks another model; NVIDIA_BASE_URL is for tests.
 */
import { AiUnavailableError } from "./ai-error.server";

const DEFAULT_MODEL = "thinkingmachines/inkling-2-mini";
const TIMEOUT_MS = 40_000;

export const nvidiaConfigured = () => Boolean(process.env["NVIDIA_API_KEY"]);

/** The JSON object in a reply, also when the model wraps it in a code fence or adds words around it. */
function extractJson(text: string): unknown {
  const cleaned = text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced?.[1] ?? cleaned;
  try {
    return JSON.parse(body);
  } catch {
    const start = body.indexOf("{");
    const end = body.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(body.slice(start, end + 1));
    throw new Error("no JSON object");
  }
}

/** Asks the NVIDIA-hosted model for JSON that follows `schema` and returns it parsed. */
export async function generateJsonWithNvidia<T>(opts: {
  system: string;
  prompt: string;
  schema: Record<string, unknown>;
  temperature?: number;
}): Promise<T> {
  const key = process.env["NVIDIA_API_KEY"];
  if (!key) throw new AiUnavailableError("NVIDIA_API_KEY is not set", "not_configured");
  const model = process.env["NVIDIA_MODEL"]?.trim() || DEFAULT_MODEL;
  const base = process.env["NVIDIA_BASE_URL"] || "https://integrate.api.nvidia.com";

  // The API documents no JSON mode for this model, so the schema goes in the instructions and
  // the answer is parsed and checked here.
  const system = `${opts.system}

Answer with ONE JSON object and nothing else: no code fence, no words before or after. It must follow this schema (OpenAPI style; "nullable" fields may be null):
${JSON.stringify(opts.schema)}`;

  const call = (lowEffort: boolean) =>
    fetch(`${base}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: opts.prompt },
        ],
        temperature: Math.min(1, opts.temperature ?? 0.6),
        max_tokens: 4096,
        stream: false,
        // A hint only; the chat needs quick answers more than deep reasoning.
        ...(lowEffort && { reasoning_effort: "low" }),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

  let res: Response;
  try {
    res = await call(true);
    // If the hint is not accepted, ask again without it.
    if (res.status === 400 || res.status === 422) res = await call(false);
  } catch (err) {
    const timedOut = err instanceof Error && /timeout|abort/i.test(`${err.name} ${err.message}`);
    throw new AiUnavailableError(
      timedOut ? `NVIDIA model did not answer within ${TIMEOUT_MS / 1000}s` : `Could not reach NVIDIA: ${err}`,
      timedOut ? "nvidia_timeout" : "nvidia_network",
    );
  }
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    throw new AiUnavailableError(`NVIDIA answered ${res.status}: ${detail}`, `nvidia_${res.status}`);
  }
  const data = (await res.json()) as { choices?: { message?: { content?: string | null } }[] };
  const text = data.choices?.[0]?.message?.content ?? "";
  try {
    return extractJson(text) as T;
  } catch {
    throw new AiUnavailableError("NVIDIA model did not return JSON", "nvidia_bad_json");
  }
}
