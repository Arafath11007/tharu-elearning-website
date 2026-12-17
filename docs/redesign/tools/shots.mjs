// Takes the v2-* screenshots. Run: node docs/redesign/tools/shots.mjs [name filter]
import { createRequire } from 'node:module';
const here = new URL('..', import.meta.url).pathname;
const { chromium } = createRequire(here + '../../e2e/')('playwright');
const page = 'file://' + here + 'home-v2.html?';
const only = new RegExp(process.argv[2] || '.');
// [width, query, company, open the list, full page]
const shots = {
  'in-1440': [1440, 'market=india', 'BSE:RELIANCE'], 'us-1440': [1440, 'market=us', 'NYSE:JPM'],
  'in-390': [390, 'market=india', 'BSE:RELIANCE'], 'us-390': [390, 'market=us', 'NYSE:JPM'],
  'picker-1440': [1440, 'market=india', '', true], 'picker-390': [390, 'market=india', '', true],
  'fallback-1440': [1440, 'market=india&chart=off'], 'fallback-us-1440': [1440, 'market=us&chart=off'],
  'fallback-390': [390, 'market=india&chart=off'],
  'full-1440': [1440, 'market=india', '', false, true], 'full-768': [768, 'market=india', '', false, true],
  'full-390': [390, 'market=india', '', false, true],
};
const browser = await chromium.launch({ channel: 'chromium' });
for (const [name, [width, query, company, list, full]] of Object.entries(shots).filter(([k]) => only.test(k))) {
  const height = { 1440: 900, 768: 1024, 390: 844 }[width];
  // Emulated pixel ratios above 1 halve the embed in headless Chromium, so every shot uses 1.
  const p = await browser.newPage({ viewport: { width, height }, isMobile: width === 390, hasTouch: width === 390, reducedMotion: 'reduce' });
  await p.goto(page + query);
  if (!query.includes('off')) {
    await p.waitForSelector('.plot.ready', { timeout: 30000 });
    if (company) {
      await p.evaluate((s) => document.querySelector(`.op[data-s="${s}"]`).click(), company);
      await p.waitForSelector('.plot.ready', { timeout: 30000 });
      await p.evaluate(() => document.activeElement.blur());
    }
    await p.waitForTimeout(4000);
  }
  if (list) { await p.click('.pick'); await p.waitForTimeout(400); }
  const path = `${here}v2-${name}.png`;
  if (!full) await p.screenshot({ path });
  else {
    // A full-page capture resizes the window and blanks the embed, so the real first viewport is laid on top.
    const top = (await p.screenshot()).toString('base64');
    await p.locator('.por img').evaluate((i) => { i.loading = 'eager'; return i.decode(); });
    await p.evaluate(([src, w]) => {
      const i = new Image(); i.src = 'data:image/png;base64,' + src;
      i.style.cssText = `position:absolute;left:0;top:0;width:${w}px;z-index:99`;
      document.body.append(i); return i.decode();
    }, [top, width]);
    await p.screenshot({ path, fullPage: true });
  }
  await p.close();
  console.log(name);
}
await browser.close();
