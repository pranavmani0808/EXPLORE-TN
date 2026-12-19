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
  // Reasoning comes first in <think> tags, sometimes without the closing tag.
  const cleaned = text
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/^[\s\S]*<\/think>/, "")
    .trim();
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced?.[1] ?? cleaned;
  const end = body.lastIndexOf("}");
  // Words before the object can hold braces too, so try each "{" until one starts valid JSON.
  for (
    let start = body.indexOf("{");
    start >= 0 && start < end;
    start = body.indexOf("{", start + 1)
  ) {
    const object = body.slice(start, end + 1);
    for (const candidate of [object, object.replace(/,\s*([}\]])/g, "$1")]) {
      try {
        return JSON.parse(candidate);
      } catch {
        // A comma before a closing bracket is a common slip; otherwise try the next "{".
      }
    }
  }
  throw new Error("no JSON object");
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

  const call = (lowEffort: boolean, temperature = Math.min(1, opts.temperature ?? 0.6)) =>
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
        temperature,
        max_tokens: 8192,
        stream: false,
        // A hint only; the chat needs quick answers more than deep reasoning.
        ...(lowEffort && { reasoning_effort: "low" }),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

  type Reply = {
    choices?: {
      finish_reason?: string;
      message?: { content?: string | null; reasoning_content?: string | null };
    }[];
  };
  const ask = async (lowEffort: boolean, temperature?: number) => {
    let res: Response;
    try {
      res = await call(lowEffort, temperature);
      // If the hint is not accepted, ask again without it.
      if (res.status === 400 || res.status === 422) res = await call(false, temperature);
    } catch (err) {
      const timedOut = err instanceof Error && /timeout|abort/i.test(`${err.name} ${err.message}`);
      throw new AiUnavailableError(
        timedOut
          ? `NVIDIA model did not answer within ${TIMEOUT_MS / 1000}s`
          : `Could not reach NVIDIA: ${err}`,
        timedOut ? "nvidia_timeout" : "nvidia_network",
      );
    }
    if (!res.ok) {
      const detail = (await res.text().catch(() => "")).slice(0, 300);
      throw new AiUnavailableError(
        `NVIDIA answered ${res.status}: ${detail}`,
        `nvidia_${res.status}`,
      );
    }
    const choice = ((await res.json()) as Reply).choices?.[0];
    // Some reasoning models put the whole answer in reasoning_content and leave content empty.
    const text = choice?.message?.content || choice?.message?.reasoning_content || "";
    try {
      return extractJson(text) as T;
    } catch {
      throw new AiUnavailableError(
        `NVIDIA model did not return JSON (finish ${choice?.finish_reason}, ${text.length} chars): ${text.slice(0, 500)}`,
        choice?.finish_reason === "length" ? "nvidia_too_long" : "nvidia_bad_json",
        text.slice(0, 300),
      );
    }
  };

  try {
    return await ask(true);
  } catch (err) {
    // A reply that is not JSON is usually a one-off: ask once more, cooler and without the hint.
    if (!(err instanceof AiUnavailableError) || !/bad_json|too_long/.test(err.reason)) throw err;
    console.warn(err.message);
    return await ask(false, 0.2);
  }
}
