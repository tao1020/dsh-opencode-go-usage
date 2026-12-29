import assert from "node:assert/strict";
import test from "node:test";
import { Context } from "@deepseek-ai/cordis";
import Gateway from "./index.js";
import { TYPERT } from "./typert.host.js";

test("Cordis mounts and removes the usage remote with strict Typert results", async (t) => {
  const ctx = new Context();
  t.after(() => ctx.fiber.dispose());
  ctx.provide("credentials", { resolve: async () => ({ value: "fixture" }) });
  ctx.provide("settings", {});
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ usage: { weekly: { percent: "15" } } }));
  const fiber = await ctx.plugin(Gateway, { baseUrl: "https://fixture.invalid/usage" });
  await fiber.await();
  const schema = TYPERT.invocations[0].result.create();
  const result = schema.parse(await ctx.opencodeUsage.usage());
  assert.equal(result.usage.weekly.percent, 15);
  assert.equal(fetch.mock.calls[0].arguments[1].headers.Authorization, "Bearer fixture");
  fetch.mock.mockImplementation(() => new Response(null, { status: 401 }));
  assert.equal(schema.parse(await ctx.opencodeUsage.usage()).error, "unauthorized");
  await fiber.dispose();
  assert.equal(ctx.opencodeUsage, undefined);
});
