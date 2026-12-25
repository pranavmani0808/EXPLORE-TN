/**
 * Picks the AI for the trip planner. NVIDIA (NVIDIA_API_KEY) comes first; Gemini (GEMINI_API_KEY)
 * is used when NVIDIA is not set up, or as a backup when NVIDIA fails and both keys are set.
 * With neither key, or when both fail, the browser makes a rule-based plan (src/lib/rule-planner.ts).
 */
import { AiUnavailableError } from "./ai-error.server";
import { generateJsonWithGemini, geminiConfigured } from "./gemini.server";
import { generateJsonWithNvidia, nvidiaConfigured } from "./nvidia.server";

export { AiUnavailableError };

export const aiConfigured = () => nvidiaConfigured() || geminiConfigured();

export async function generateJson<T>(opts: {
  system: string;
  prompt: string;
  schema: Record<string, unknown>;
  temperature?: number;
}): Promise<T> {
  if (nvidiaConfigured()) {
    try {
      return await generateJsonWithNvidia<T>(opts);
    } catch (err) {
      // A busy model often answers a moment later; the traveller waits a second at most.
      if (err instanceof AiUnavailableError && /^nvidia_(429|5\d\d|network)$/.test(err.reason)) {
        console.warn("[llm] NVIDIA is busy, asking once more:", err.message);
        await new Promise((done) => setTimeout(done, 800));
        const again = await generateJsonWithNvidia<T>(opts).catch(() => null);
        if (again) return again;
      }
      if (!geminiConfigured()) throw err;
      console.warn("[llm] NVIDIA failed, trying Gemini:", err instanceof Error ? err.message : err);
    }
  }
  return generateJsonWithGemini<T>(opts);
}
