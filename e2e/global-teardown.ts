import { cleanUp, clearRateLimits, refreshSite } from "./stack";

export default async function tearDown() {
  cleanUp();
  await clearRateLimits();
  await refreshSite();
}
