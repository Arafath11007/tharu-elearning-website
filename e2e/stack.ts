import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import path from "node:path";

// The same variables as docker-compose.yml, so another copy of the stack can be tested too.
const env = process.env;
export const SITE = env.SITE_URL ?? `http://localhost:${env.WEB_PORT ?? 3000}`;
export const API = env.NEXT_PUBLIC_API_URL ?? `http://localhost:${env.API_PORT ?? 8000}`;
const ROOT = path.resolve(import.meta.dirname, "..");

/** Everything the tests create carries this, and clean-up removes nothing else. */
const MARK = "e2e-test";
export const newEmail = () => `${MARK}+${randomUUID().slice(0, 8)}@example.com`;
export const PUBLIC_COURSE = `${MARK}-public`;
export const DRAFT_COURSE = `${MARK}-draft`;

function compose(args: string[], input?: string): string {
  return execFileSync("docker", ["compose", ...args], { cwd: ROOT, input, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
}

/** Runs SQL and returns one string for each row, with columns separated by "|". */
export function sql(text: string): string[] {
  const out = compose(["exec", "-T", "db", "psql", "-U", "edufex", "-d", "edufex", "-qtA", "-v", "ON_ERROR_STOP=1"], text);
  return out.split("\n").filter(Boolean);
}

export const enquiriesFrom = (email: string) =>
  sql(`SELECT e.name, e.email, coalesce(e.phone, '-'), coalesce(e.message, '-'), coalesce(c.slug, '-'), e.status, e.consented_at IS NOT NULL
       FROM enquiries e LEFT JOIN courses c ON c.id = e.course_id WHERE e.email = '${email}'`);

export function addCourse(slug: string, status: "draft" | "published", title: string): void {
  if (!slug.startsWith(MARK)) throw new Error("Test courses need the test prefix");
  sql(`INSERT INTO courses (slug, status, sort_order, title, summary, description, market, level, delivery, duration_weeks, format, prerequisites, price_amount)
       VALUES ('${slug}', '${status}', 9999, '${title}', 'Added by a test.', 'Added by a test.', 'india', 'beginner', 'recorded', 1, 'Test', 'None', 1)`);
}

export function cleanUp(): void {
  sql(`DELETE FROM enquiries WHERE email LIKE '${MARK}+%@example.com'; DELETE FROM courses WHERE slug LIKE '${MARK}-%';`);
}

export async function refreshSite(): Promise<void> {
  const response = await fetch(`${SITE}/api/revalidate`, {
    method: "POST", headers: { "x-revalidate-secret": env.REVALIDATE_SECRET ?? "dev-only-revalidate" },
  });
  if (!response.ok) throw new Error(`Refreshing the site answered ${response.status}`);
}

/** The limits live in the API's memory, so a restart is the only way to clear them. */
export async function clearRateLimits(): Promise<void> {
  compose(["restart", "api"]);
  for (let attempt = 0; attempt < 60; attempt++) {
    if (await fetch(`${API}/health`).then((r) => r.ok, () => false)) return;
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error("The API did not come back after a restart");
}
