import assert from "node:assert/strict";
import http from "node:http";
import { AiUnavailableError, aiConfigured, generateJson } from "./llm.server";

async function main() {
  const prevKey = process.env["NVIDIA_API_KEY"];
  const prevBase = process.env["NVIDIA_BASE_URL"];
  const prevModel = process.env["NVIDIA_MODEL"];

  try {
    // 1. Key removed -> unconfigured and throws AiUnavailableError("not_configured") for caller fallback.
    delete process.env["NVIDIA_API_KEY"];
    assert.equal(aiConfigured(), false, "aiConfigured must be false when NVIDIA_API_KEY is unset");
    await assert.rejects(
      () =>
        generateJson<{ ok: boolean }>({
          system: "Return ok",
          prompt: "test",
          schema: { type: "OBJECT", properties: { ok: { type: "BOOLEAN" } } },
        }),
      (err: unknown) => err instanceof AiUnavailableError && err.reason === "not_configured",
    );

    // 2. Key set -> calls NVIDIA OpenAI-compatible endpoint and parses response JSON.
    let mode: "ok" | "rate_limit" | "server_error" = "ok";
    let calls = 0;
    const server = http.createServer((req, res) => {
      calls++;
      if (req.url !== "/v1/chat/completions" || req.method !== "POST") {
        res.statusCode = 404;
        res.end("not found");
        return;
      }
      if (mode === "rate_limit") {
        res.statusCode = 429;
        res.end("rate limited");
        return;
      }
      if (mode === "server_error") {
        res.statusCode = 500;
        res.end("upstream down");
        return;
      }
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ destination: "Ooty", days: 2 }) } }],
        }),
      );
    });

    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
    try {
      const addr = server.address();
      assert.ok(addr && typeof addr === "object");
      process.env["NVIDIA_API_KEY"] = "nvapi-test-key";
      process.env["NVIDIA_BASE_URL"] = `http://127.0.0.1:${addr.port}`;
      process.env["NVIDIA_MODEL"] = "test-model";
      assert.equal(aiConfigured(), true, "aiConfigured must be true when NVIDIA_API_KEY is set");

      const data = await generateJson<{ destination: string; days: number }>({
        system: "Plan trip",
        prompt: "2 days Ooty",
        schema: {
          type: "OBJECT",
          properties: { destination: { type: "STRING" }, days: { type: "INTEGER" } },
        },
      });
      assert.equal(data.destination, "Ooty");
      assert.equal(data.days, 2);
      assert.equal(calls, 1);

      // 3. Rate limit / 5xx retries once on NVIDIA then throws AiUnavailableError so UI falls back to rules.
      mode = "rate_limit";
      calls = 0;
      await assert.rejects(
        () =>
          generateJson<{ destination: string }>({
            system: "Plan trip",
            prompt: "Kodaikanal",
            schema: { type: "OBJECT", properties: { destination: { type: "STRING" } } },
          }),
        (err: unknown) => err instanceof AiUnavailableError && err.reason === "nvidia_429",
      );
      assert.equal(calls, 2, "429 should retry once on NVIDIA then fail cleanly for rule fallback");

      mode = "server_error";
      calls = 0;
      await assert.rejects(
        () =>
          generateJson<{ destination: string }>({
            system: "Plan trip",
            prompt: "Madurai",
            schema: { type: "OBJECT", properties: { destination: { type: "STRING" } } },
          }),
        (err: unknown) => err instanceof AiUnavailableError && err.reason === "nvidia_500",
      );
      assert.equal(calls, 2, "500 should retry once on NVIDIA then fail cleanly for rule fallback");
    } finally {
      server.close();
    }
  } finally {
    if (prevKey === undefined) delete process.env["NVIDIA_API_KEY"];
    else process.env["NVIDIA_API_KEY"] = prevKey;
    if (prevBase === undefined) delete process.env["NVIDIA_BASE_URL"];
    else process.env["NVIDIA_BASE_URL"] = prevBase;
    if (prevModel === undefined) delete process.env["NVIDIA_MODEL"];
    else process.env["NVIDIA_MODEL"] = prevModel;
  }

  console.log("llm-nvidia: ok");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
