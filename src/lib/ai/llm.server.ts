/**
 * Picks the AI for the trip planner. NVIDIA (NVIDIA_API_KEY) comes first; Gemini (GEMINI_API_KEY)
 * is used when NVIDIA is not set up, or as a backup when NVIDIA fails and both keys are set.
 * With neither key the planner uses its rule-based plans.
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
      if (!geminiConfigured()) throw err;
      console.warn("[llm] NVIDIA failed, trying Gemini:", err instanceof Error ? err.message : err);
    }
  }
  return generateJsonWithGemini<T>(opts);
}
