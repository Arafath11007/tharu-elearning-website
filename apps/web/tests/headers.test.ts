import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

test("the security policy allows the API address, the market chart's frame and nothing else", async () => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.com/base");
  const { default: config } = await import("../next.config");
  const [{ headers }] = await config.headers!();
  const policy = headers.find(({ key }) => key === "Content-Security-Policy")!.value;
  expect(policy).toContain("connect-src 'self' https://api.example.com;");
  expect(policy).toContain("frame-src https://www.tradingview-widget.com;");
  expect(policy.match(/https?:\/\/[^\s;]+/g)).toEqual(["https://api.example.com", "https://www.tradingview-widget.com"]);
  expect(policy).not.toContain("unsafe-eval");
});
