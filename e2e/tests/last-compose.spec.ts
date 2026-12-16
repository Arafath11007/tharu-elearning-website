import { execFileSync } from "node:child_process";
import path from "node:path";
import { expect, test } from "@playwright/test";

/** The configuration with development defaults, whatever the .env file in the root says. */
function config(env: Record<string, string>) {
  const out = execFileSync("docker", ["compose", "--env-file", "/dev/null", "config", "--format", "json"], {
    cwd: path.resolve(import.meta.dirname, "../.."), encoding: "utf8",
    env: { PATH: process.env.PATH!, HOME: process.env.HOME!, ...env },
  });
  return JSON.parse(out).services;
}

test("changing only the ports moves every local address with them", () => {
  const { api, web } = config({ WEB_PORT: "3456", API_PORT: "8456" });
  expect(api.environment.CORS_ORIGINS).toBe("http://localhost:3456");
  expect(api.environment.ADMIN_URL).toBe("http://localhost:8456/admin");
  expect(web.environment.NEXT_PUBLIC_API_URL).toBe("http://localhost:8456");
  expect(web.environment.SITE_URL).toBe("http://localhost:3456");
});

test("the database does not write rows, which hold visitors' details, to its log", () => {
  expect(config({}).db.command.join(" ")).toContain("log_error_verbosity=terse");
});
