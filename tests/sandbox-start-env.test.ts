// The base Container's start() uses `options.envVars ?? this.envVars`: it
// replaces, it does not merge. The SDK keeps SANDBOX_INTERCEPT_HTTPS in
// this.envVars, and the container only trusts the interception CA with it.

import { describe, expect, it, vi } from "vitest";

vi.mock("@cloudflare/sandbox", () => ({
  Sandbox: class {},
  getSandbox: () => ({}),
}));
vi.mock("../src/tools/cf", () => ({ buildCfTools: () => ({}) }));
vi.mock("../src/isolate/custom-dispatch", () => ({
  runCustomToolDispatcher: async () => {},
}));
vi.mock("../src/isolate/tools", () => ({ isolateBrowserTools: () => ({}) }));

import { Sandbox } from "../src/microvm/sandbox";

function fakeSandbox() {
  const start = vi.fn(async (_options?: unknown) => {});
  const self = {
    envVars: { SANDBOX_INTERCEPT_HTTPS: "1" },
    bootPromise: undefined,
    isLive: async () => false,
    restoreLatestSnapshot: async () => false,
    start,
  };
  const boot = (env?: Record<string, string>) =>
    Sandbox.prototype.ensureStarted.call(self as unknown as Sandbox, env);
  return { boot, start };
}

describe("Sandbox.ensureStarted", () => {
  it("keeps the SDK's HTTPS flag when dispatch passes its own env", async () => {
    const { boot, start } = fakeSandbox();
    await boot({ ANTHROPIC_SESSION_ID: "sesn_1" });
    expect(start.mock.calls).toEqual([
      [
        {
          envVars: {
            SANDBOX_INTERCEPT_HTTPS: "1",
            ANTHROPIC_SESSION_ID: "sesn_1",
          },
        },
      ],
    ]);
  });

  it("leaves the SDK defaults alone when no env is passed", async () => {
    const { boot, start } = fakeSandbox();
    await boot();
    expect(start.mock.calls).toEqual([[undefined]]);
  });
});
