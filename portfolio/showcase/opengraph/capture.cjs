// Captures fresh DPR-2 screenshots of the LIVE site into ./raw/
const path = require("path");
const { chromium } = require("/home/h14h/code/chicago-results/node_modules/playwright-core");
const BASE = "https://opengraph.h14h.com/";
const out = (f) => path.join(__dirname, "raw", f);

async function openResult(page, target) {
  await page.goto(`${BASE}?url=${encodeURIComponent(target)}`, { waitUntil: "networkidle" });
  await page.waitForSelector("#tags-heading", { timeout: 30000 });
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
}

(async () => {
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
  const errors = [];
  const watch = (p) => p.on("pageerror", (e) => errors.push(e.message));

  // Desktop: ?url= deep link to pizza.h14h.com, scrolled to the URL field and link-preview card.
  const d = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" })).newPage();
  watch(d);
  await openResult(d, "pizza.h14h.com");
  await d.evaluate(() => {
    const form = document.querySelector("form");
    window.scrollTo(0, form.getBoundingClientRect().top + window.scrollY - 28);
  });
  await d.waitForTimeout(300);
  await d.screenshot({ path: out("desktop-pizza.png") });

  // Close-ups at a narrower window so their text stays legible when scaled down.
  const n = await (await browser.newContext({ viewport: { width: 700, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce" })).newPage();
  watch(n);

  // The first rows of the "All tags" list for pizza.h14h.com.
  await openResult(n, "pizza.h14h.com");
  const tags = n.locator("section[aria-labelledby=tags-heading]");
  const box = await tags.boundingBox();
  // End the crop just below a row divider (after the og:title row) so no text is cut.
  const rowBottom = await n.locator("section[aria-labelledby=tags-heading] dl > div").nth(3).evaluate((el) => el.getBoundingClientRect().bottom + window.scrollY);
  await n.screenshot({ path: out("tags-pizza.png"), fullPage: true, clip: { x: box.x - 16, y: box.y - 14, width: box.width + 32, height: rowBottom - box.y + 14 + 14 } });

  // Essential-tags checklist with real gaps (go.dev lacks og:type and og:site_name).
  await openResult(n, "go.dev");
  const ess = n.locator("section[aria-labelledby=essentials-heading]");
  const eb = await ess.boundingBox();
  await n.screenshot({ path: out("essentials-go-dev.png"), fullPage: true, clip: { x: eb.x - 16, y: eb.y - 14, width: eb.width + 32, height: eb.height + 28 } });

  // Phone: pareto.h14h.com, scrolled to the link preview card.
  const m = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce" })).newPage();
  watch(m);
  await openResult(m, "pareto.h14h.com");
  await m.evaluate(() => {
    const el = document.getElementById("preview-heading");
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 56);
  });
  await m.waitForTimeout(300);
  await m.screenshot({ path: out("phone-pareto.png") });

  await browser.close();
  console.log("page errors:", errors.length ? errors : "none");
})().catch((e) => { console.error(e); process.exit(1); });
