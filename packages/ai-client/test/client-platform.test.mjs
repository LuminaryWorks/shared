import assert from "node:assert/strict";
import { test } from "node:test";
import { createAIClient } from "../dist/client.js";

test("platform complete refuses ephemeral secrets when forbidEphemeralOnPlatform", async () => {
  const client = createAIClient({
    baseUrl: "http://127.0.0.1:9",
    apiKey: "svc",
    productCode: "dataluminary",
    forbidEphemeralOnPlatform: true,
  });
  await assert.rejects(
    () =>
      client.complete({
        ephemeral: {
          providerType: "openai",
          model: "gpt-test",
          secret: "sk-leak",
        },
        messages: [{ role: "user", content: "hi" }],
      }),
    /EPHEMERAL_NOT_ALLOWED/,
  );
});

test("platform complete requires connectionUid when ephemeral is forbidden", async () => {
  const client = createAIClient({
    baseUrl: "http://127.0.0.1:9",
    apiKey: "svc",
    forbidEphemeralOnPlatform: true,
  });
  await assert.rejects(
    () =>
      client.complete({
        messages: [{ role: "user", content: "hi" }],
      }),
    /connectionUid/,
  );
});
