/**
 * Picks the AI for the trip planner using NVIDIA (NVIDIA_API_KEY).
 * When NVIDIA is not set up, errors, times out, or hits rate limits, it fails fast so the
 * browser falls back cleanly to the rule-based planner (src/lib/rule-planner.ts).
 */
import { AiUnavailableError } from "./ai-error.server";
import { generateJsonWithNvidia, nvidiaConfigured } from "./nvidia.server";

export { AiUnavailableError };

export const aiConfigured = () => nvidiaConfigured();

export async function generateJson<T>(opts: {
  system: string;
  prompt: string;
  schema: Record<string, unknown>;
  temperature?: number;
  timeoutMs?: number;
}): Promise<T> {
  if (!nvidiaConfigured()) {
    throw new AiUnavailableError("NVIDIA_API_KEY is not set", "not_configured");
  }
  try {
    return await generateJsonWithNvidia<T>(opts);
  } catch (err) {
    // A busy model often answers a moment later; retry once on rate limits/5xx/network blips.
    if (err instanceof AiUnavailableError && /^nvidia_(429|5\d\d|network)$/.test(err.reason)) {
      console.warn("[llm] NVIDIA is busy, asking once more:", err.message);
      await new Promise((done) => setTimeout(done, 800));
      return await generateJsonWithNvidia<T>(opts);
    }
    throw err;
  }
}
