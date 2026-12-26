import { AIGenerationDTO } from "./types";
import { getApiBaseUrl } from "./config";

export class AIApiRepository {
  static async generatePlaceDescription(placeName: string, district: string): Promise<AIGenerationDTO> {
    const traceId = `tr-${Date.now()}`;
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/v1/ai/place-description`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ placeName, district, traceId }),
      });
      if (res.ok) {
        const data = await res.json();
        return { text: data.text, tokenCount: data.tokens || 420, traceId };
      }
    } catch (err) {
      console.warn("[AIApiRepository] NVIDIA AI API offline:", err);
    }

    throw new Error("The AI guide writer is not available right now.");
  }

  static async generateTripPlan(origin: string, destination: string, days: number): Promise<{ itinerary: string; tokens: number; traceId: string }> {
    const traceId = `tr-${Date.now()}`;
    try {
      const baseUrl = getApiBaseUrl();
      const res = await fetch(`${baseUrl}/api/v1/ai/trip-plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origin, destination, days, traceId }),
      });
      if (res.ok) {
        const data = await res.json();
        return { itinerary: data.itinerary, tokens: data.tokens || 540, traceId };
      }
    } catch (err) {
      console.warn("[AIApiRepository] NVIDIA Trip Planner backend offline:", err);
    }

    throw new Error("The AI trip planner is not available right now.");
  }
}
