/** An AI provider could not give an answer; the planner then falls back to its rules. */
export class AiUnavailableError extends Error {
  /** A short code that is safe to show in the API response, e.g. "timeout" or "gemini_403". */
  constructor(
    message: string,
    readonly reason = "unavailable",
  ) {
    super(message);
  }
}
