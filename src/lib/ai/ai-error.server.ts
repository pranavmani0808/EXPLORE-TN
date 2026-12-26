/** An AI provider could not give an answer; the planner asks the traveller to try again. */
export class AiUnavailableError extends Error {
  /** A short code that is safe to show in the API response, e.g. "nvidia_timeout" or "nvidia_429". */
  constructor(
    message: string,
    readonly reason = "unavailable",
    /** For a reply the planner could not read: its start, to see what the model sent. */
    readonly sample?: string,
  ) {
    super(message);
  }
}
