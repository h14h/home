// Captures fresh raw screenshots of the live feddup site into ./raw (DPR 2).
// Read-only: it only browses https://feddup.h14h.com. Content is live Reddit
// data, so re-running later will produce different posts (the post ids below
// may also expire).
const { chromium } = require("/home/h14h/code/chicago-results/node_modules/playwright-core");
const path = require("path");
const RAW = path.join(__dirname, "raw");
const BASE = "https://feddup.h14h.com";
const SUB = "LandscapePhotography";
const HERO_POST = "1yb0ph3"; // Convict Lake, CA
const PHONE_POST = "1yawwo6"; // Hidden waterfall in the Dolomites

async function imagesSettled(page) {
  await page.waitForFunction(() => [...document.images].some(i => i.getBoundingClientRect().width > 150), null, { timeout: 30000 }).catch(() => {});
  await page.waitForFunction(() => [...document.images].filter(i => {
    const r = i.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight && r.width > 0;
  }).every(i => i.complete && i.naturalWidth > 0), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(800);
}

(async () => {
  const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
  const desk = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const p = await desk.newPage();
  await p.mouse.move(1439, 899);

  // 1. Desktop feed (one post at a time, header with pinned / sort / grid, up/down nav)
  await p.goto(`${BASE}/r/${SUB}?post=${HERO_POST}`, { waitUntil: "networkidle" });
  await imagesSettled(p);
  await p.screenshot({ path: `${RAW}/desktop-feed.png` });

  // 2. Grid view
  await p.goto(`${BASE}/r/${SUB}?view=grid`, { waitUntil: "networkidle" });
  await p.evaluate(() => window.scrollTo(0, 0));
  await imagesSettled(p);
  await p.screenshot({ path: `${RAW}/desktop-grid.png`, clip: { x: 132, y: 0, width: 1176, height: 720 } });

  // 3. Pinned posts (megaphone) on r/chicago
  await p.goto(`${BASE}/r/chicago`, { waitUntil: "networkidle" });
  await p.waitForTimeout(2000);
  await p.click("button[aria-label='Pinned posts']");
  await p.getByText("Scanning recent posts").waitFor({ state: "detached", timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(1000);
  await p.screenshot({ path: `${RAW}/desktop-pinned.png`, clip: { x: 440, y: 0, width: 880, height: 340 } });

  // 4. Post comments thread, at phone width (shorter lines read better as a close-up)
  {
    const nc = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const np = await nc.newPage();
    await np.goto(`${BASE}/r/${SUB}/comments/${PHONE_POST}/x/`, { waitUntil: "networkidle" });
    await imagesSettled(np);
    const h = np.getByText("Controversial").first();
    await h.evaluate(e => e.scrollIntoView({ block: "start" }));
    await np.evaluate(() => window.scrollBy(0, -60));
    await np.waitForTimeout(800);
    const hb2 = await h.boundingBox();
    await np.screenshot({ path: `${RAW}/phone-comments.png`, clip: { x: 0, y: Math.max(0, hb2.y - 30), width: 430, height: 560 } });
    await nc.close();
  }

  // 5. Entry: r/ or u/ plus a name
  await p.goto(BASE, { waitUntil: "networkidle" });
  await p.fill("#reddit-target-input", SUB);
  await p.locator("#reddit-target-input").blur();
  await p.mouse.move(1439, 899);
  await p.waitForTimeout(500);
  const sec = await p.locator("main section").boundingBox();
  await p.screenshot({ path: `${RAW}/home-entry.png`, clip: { x: sec.x - 24, y: sec.y - 24, width: sec.width + 48, height: sec.height + 48 } });

  // 6. Phone feed
  const mob = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const m = await mob.newPage();
  await m.goto(`${BASE}/r/${SUB}?post=${PHONE_POST}`, { waitUntil: "networkidle" });
  await imagesSettled(m);
  await m.screenshot({ path: `${RAW}/phone-feed.png` });
  await b.close();
})();
