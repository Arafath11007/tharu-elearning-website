import { SITE, cleanUp, clearRateLimits, refreshSite } from "./stack";

export default async function setUp() {
  const up = await fetch(SITE).then((r) => r.ok, () => false);
  if (!up) throw new Error(`Nothing answers at ${SITE}. Run "docker compose up" in the repository root first.`);
  cleanUp(); // left by a run that was stopped
  await clearRateLimits();
  await refreshSite();
}
