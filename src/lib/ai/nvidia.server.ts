/**
 * Server-only client for models hosted on NVIDIA's API (OpenAI-compatible chat completions).
 * The key is read from NVIDIA_API_KEY on the server and never sent to the browser.
 * Optional NVIDIA_MODEL picks another model; NVIDIA_BASE_URL is for tests.
 */
import { AiUnavailableError } from "./ai-error.server";

const DEFAULT_MODEL = "thinkingmachines/inkling-2-mini";
// Longer than this and the traveller is better off with the rule-based plan. A caller can allow more.
const TIMEOUT_MS = 25_000;

export const nvidiaConfigured = () => Boolean(process.env["NVIDIA_API_KEY"]);

/** The top-level {...} blocks of a text, in order, skipping braces inside strings. */
function jsonObjects(text: string): string[] {
  const found: string[] = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = depth > 0;
    else if (c === "{") {
      if (depth++ === 0) start = i;
    } else if (c === "}" && depth > 0 && --depth === 0) found.push(text.slice(start, i + 1));
  }
  return found;
}

/** A copy of the schema rather than an answer: models sometimes echo the instructions back. */
const isSchema = (value: unknown) =>
  typeof value === "object" && value !== null && "properties" in value && "type" in value;

/**
 * The answer in a reply: the last JSON object in it that is not an echo of the schema, also when the
 * model thinks aloud first, wraps it in a code fence, or leaves a comma before a closing bracket.
 */
function extractJson(text: string): unknown {
  const cleaned = text.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/^[\s\S]*<\/think>/, "");
  for (const object of jsonObjects(cleaned).reverse()) {
    for (const candidate of [object, object.replace(/,\s*([}\]])/g, "$1")]) {
      try {
        const value: unknown = JSON.parse(candidate);
        if (!isSchema(value)) return value;
        break;
      } catch {
        // Try the repaired text, then the object before it.
      }
    }
  }
  throw new Error("no JSON object");
}

type Schema = {
  type?: string;
  enum?: string[];
  nullable?: boolean;
  items?: Schema;
  properties?: Record<string, Schema>;
};

/**
 * The answer's shape in words, e.g. {"action":"plan | ask | chat","days":"integer or null"}. Models
 * fill this in more reliably than a formal schema, which they sometimes copy back instead.
 */
function shapeOf(schema: Schema): unknown {
  const orNull = schema.nullable ? " or null" : "";
  if (schema.type === "OBJECT")
    return Object.fromEntries(
      Object.entries(schema.properties ?? {}).map(([k, v]) => [k, shapeOf(v)]),
    );
  if (schema.type === "ARRAY") return [shapeOf(schema.items ?? {})];
  if (schema.enum) return schema.enum.join(" | ") + orNull;
  return (schema.type ?? "string").toLowerCase() + orNull;
}

/** Asks the NVIDIA-hosted model for JSON that follows `schema` and returns it parsed. */
export async function generateJsonWithNvidia<T>(opts: {
  system: string;
  prompt: string;
  schema: Record<string, unknown>;
  temperature?: number;
  timeoutMs?: number;
}): Promise<T> {
  const timeoutMs = opts.timeoutMs ?? TIMEOUT_MS;
  const key = process.env["NVIDIA_API_KEY"];
  if (!key) throw new AiUnavailableError("NVIDIA_API_KEY is not set", "not_configured");
  const model = process.env["NVIDIA_MODEL"]?.trim() || DEFAULT_MODEL;
  const base = process.env["NVIDIA_BASE_URL"] || "https://integrate.api.nvidia.com";

  // The API documents no JSON mode for this model, so the schema goes in the instructions and
  // the answer is parsed and checked here.
  const system = `${opts.system}

Answer with ONE JSON object and nothing else: no code fence, no words before or after. It has these fields; each value here only says what kind of value to write, so put your real answer in its place and never copy this description:
${JSON.stringify(shapeOf(opts.schema as Schema))}`;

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
      signal: AbortSignal.timeout(timeoutMs),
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
          ? `NVIDIA model did not answer within ${timeoutMs / 1000}s`
          : `Could not reach NVIDIA: ${err}`,
        timedOut ? "nvidia_timeout" : "nvidia_network",
      );
    }
    if (!res.ok) {
      const detail = (await res.text().catch(() => "")).slice(0, 300);
      throw new AiUnavailableError(
        `NVIDIA (${model}) answered ${res.status}: ${detail}`,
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
