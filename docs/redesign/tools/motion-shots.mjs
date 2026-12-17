// Records the loader and scroll moments. Run: node docs/redesign/tools/motion-shots.mjs [loader|scroll|video]
// Loader frames are exact: every animation is paused and set to the same time.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const here = new URL('..', import.meta.url).pathname;
const { chromium } = createRequire(here + '../../e2e/')('playwright');
const url = 'file://' + here + 'home-v2.html?chart=off&loader=';
const what = process.argv[2] || 'loader scroll video';
const browser = await chromium.launch({ channel: 'chromium' });
const sizes = { 1440: 900, 390: 844 };

if (what.includes('loader')) for (const width of [1440, 390]) for (const market of width === 1440 ? ['india', 'us'] : ['india']) {
  const p = await browser.newPage({ viewport: { width, height: sizes[width] } });
  await p.addInitScript(() => { const t = window.setTimeout; window.setTimeout = (f, d, ...a) => t(f, d === 1300 ? 1e6 : d, ...a); });
  await p.goto(url + 'on&market=' + market, { waitUntil: 'commit' });
  await p.waitForFunction(() => document.readyState === 'complete');
  for (const [i, t] of [180, 340, 520, 800, 980].entries()) {
    await p.evaluate((t) => document.getAnimations().forEach((a) => { if (a.effect.target.closest('.ld')) { a.pause(); a.currentTime = t; } }), t);
    await p.screenshot({ path: `${here}v2-motion-loader-${market}-${width}-${i + 1}.png` });
  }
  await p.close();
}
if (what.includes('scroll')) for (const width of [1440, 390]) {
  const p = await browser.newPage({ viewport: { width, height: sizes[width] } });
  await p.goto(url + 'off&market=india');
  const moment = async (sel, name, part, wait = 0) => {
    const y = await p.evaluate(([s, k]) => document.querySelector(s).getBoundingClientRect().top + scrollY - innerHeight * k, [sel, part]);
    await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y);
    await p.waitForTimeout(wait);
    await p.screenshot({ path: `${here}v2-motion-${name}-${width}.png` });
  };
  await moment('.por', 'portrait', 0.62, 100);
  await moment('.win', 'trade-1', 0.45, 350); await moment('.win', 'trade-2', 0.3, 1200);
  await moment('.less', 'lesson-1', 0.62, 100); await moment('.less', 'lesson-2', 0.25, 100);
  await moment('.row', 'bars-1', 0.5, 170); await moment('.row', 'bars-2', 0.45, 900);
  await moment('.hrs', 'night-1', 0.62, 100); await moment('.hrs', 'night-2', 0.2, 100);
  await p.close();
}
if (what.includes('video')) for (const width of [1440, 390]) {
  const size = { width, height: sizes[width] }, dir = here + 'tools/video';
  const c = await browser.newContext({ viewport: size, recordVideo: { dir, size } });
  const p = await c.newPage();
  await p.goto(url + 'on&market=india');
  await p.waitForTimeout(2200);
  await p.evaluate(async () => { // a steady reader, about one screen in two seconds
    document.documentElement.style.scrollBehavior = 'auto';
    const end = document.body.scrollHeight - innerHeight; let last = performance.now(), y = 0;
    while (y < end) { const now = await new Promise(requestAnimationFrame); y += (now - last) * innerHeight / 2100; last = now; scrollTo(0, y); }
  });
  await p.waitForTimeout(600);
  const v = p.video(); await c.close();
  fs.renameSync(await v.path(), `${here}v2-motion-${width}.webm`);
}
await browser.close();
