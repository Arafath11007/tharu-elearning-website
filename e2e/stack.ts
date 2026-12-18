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

export type ChartSource = "off" | "tradingview" | "own";

/** Switches the chart on Home and refreshes the site. Returns what it was, to put back. */
export async function setChartSource(source: ChartSource): Promise<ChartSource> {
  const [before] = sql("SELECT market_chart_source FROM profiles");
  sql(`UPDATE profiles SET market_chart_source = '${source}'`);
  await refreshSite();
  return before as ChartSource;
}

/** Loads invented daily prices for one company as real prices, through the API's importer, ending well over 35 days ago. */
export function loadRealPrices(market: "india" | "us", symbol: string, days = 80): void {
  const lines = ["date,open,high,low,close,volume"];
  const day = new Date(Date.UTC(2026, 0, 5));
  for (let index = 0; lines.length <= days; day.setUTCDate(day.getUTCDate() + 1)) {
    if (day.getUTCDay() % 6 === 0) continue;
    const open = 100 + 8 * Math.sin(index / 6) + (index % 5);
    const close = open + (index % 3 === 0 ? -2.5 : 1.75);
    lines.push(`${day.toISOString().slice(0, 10)},${open.toFixed(2)},${(Math.max(open, close) + 1.2).toFixed(2)},${(Math.min(open, close) - 1.1).toFixed(2)},${close.toFixed(2)},${1000 + index * 37}`);
    index++;
  }
  const file = `/tmp/${MARK}-prices.csv`;
  compose(["exec", "-T", "api", "sh", "-c", `cat > ${file}`], `${lines.join("\n")}\n`);
  // The image has its packages installed and no writable uv cache, so plain python.
  compose(["exec", "-T", "api", "python", "-m", "app.market_import", "csv", file, "--market", market, "--symbol", symbol, "--source", REAL_SOURCE, "--attribution", TEST_LICENCE.attribution, "--replace"]);
  compose(["exec", "-T", "api", "rm", file]);
}

export const REAL_SOURCE = `${MARK} provider file`;

export function removeRealPrices(): void {
  sql(`DELETE FROM market_bars WHERE kind = 'real' AND source = '${REAL_SOURCE}'`);
}

export const TEST_LICENCE = { provider: "Example Data Ltd", attribution: "Prices: Example Data Ltd." };

/** Switches "Market data" to real prices with a filled-in test licence, or back. Returns the settings to put back. */
export async function setDataMode(mode: "sample" | "real", markets: { india: boolean; us: boolean } = { india: true, us: true }): Promise<string> {
  const [before] = sql(`SELECT json_build_object('data_mode', data_mode, 'provider_name', provider_name, 'attribution', attribution,
    'licence_reference', licence_reference, 'licence_confirmed', licence_confirmed, 'licence_expires_on', licence_expires_on,
    'licence_india', licence_india, 'licence_us', licence_us, 'licence_confirmed_by', licence_confirmed_by,
    'licence_confirmed_at', licence_confirmed_at) FROM market_data_settings`);
  if (mode === "real") {
    sql(`UPDATE market_data_settings SET data_mode = 'real', provider_name = '${TEST_LICENCE.provider}', attribution = '${TEST_LICENCE.attribution}',
         licence_reference = '${MARK} licence', licence_confirmed = true, licence_expires_on = current_date + 30,
         licence_india = ${markets.india}, licence_us = ${markets.us}, licence_confirmed_by = '${MARK}', licence_confirmed_at = now()`);
  } else {
    sql("UPDATE market_data_settings SET data_mode = 'sample'");
  }
  await refreshSite();
  return before;
}

export async function restoreDataMode(before: string): Promise<void> {
  const json = before.replace(/'/g, "''");
  sql(`UPDATE market_data_settings s SET data_mode = j.data_mode, provider_name = j.provider_name, attribution = j.attribution,
       licence_reference = j.licence_reference, licence_confirmed = j.licence_confirmed, licence_expires_on = j.licence_expires_on,
       licence_india = j.licence_india, licence_us = j.licence_us, licence_confirmed_by = j.licence_confirmed_by,
       licence_confirmed_at = j.licence_confirmed_at
       FROM json_to_record('${json}') AS j(data_mode text, provider_name text, attribution text, licence_reference text,
         licence_confirmed boolean, licence_expires_on date, licence_india boolean, licence_us boolean,
         licence_confirmed_by text, licence_confirmed_at timestamptz)`);
  await refreshSite();
}
