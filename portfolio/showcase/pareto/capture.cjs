// Fresh DPR-2 captures of the live https://pareto.h14h.com into ./raw.
// Drives the UI: picks the "Best brains" preset and orbits the 3D chart.
const path = require("path");
const { chromium } = require("/home/h14h/code/chicago-results/node_modules/playwright-core");

// SITE_URL lets a release-candidate build be captured before it goes live.
const URL = process.env.SITE_URL || "https://pareto.h14h.com/";
const RAW = path.join(__dirname, "raw");
const GL_ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

async function open(browser, viewport, extra = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, ...extra });
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(2500);
  return page;
}

async function orbit(page, dx, dy) {
  const canvas = page.locator(".chart-canvas canvas");
  await canvas.scrollIntoViewIfNeeded();
  const b = await canvas.boundingBox();
  const x = b.x + b.width * 0.55;
  const y = b.y + b.height * 0.7;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 24 });
  await page.mouse.up();
  await page.waitForTimeout(2500); // let damping settle
}

async function union(page, selectors, pad = 0) {
  const boxes = [];
  for (const s of selectors) boxes.push(await page.locator(s).first().boundingBox());
  const x = Math.min(...boxes.map((b) => b.x)) - pad;
  const y = Math.min(...boxes.map((b) => b.y)) - pad;
  const r = Math.max(...boxes.map((b) => b.x + b.width)) + pad;
  const btm = Math.max(...boxes.map((b) => b.y + b.height)) + pad;
  return { x, y, width: r - x, height: btm - y };
}

(async () => {
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: GL_ARGS });

  // Brand mark straight from the live site.
  const icon = await fetch(new globalThis.URL("favicon.svg", URL));
  require("fs").writeFileSync(path.join(RAW, "favicon.svg"), Buffer.from(await icon.arrayBuffer()));

  // Desktop: choose a preset, orbit the chart, frame the dashboard.
  const d = await open(browser, { width: 1440, height: 900 });
  await d.getByRole("button", { name: "Best brains" }).click();
  await d.waitForTimeout(800);
  await orbit(d, -80, 20);
  await d.evaluate(() => {
    const top = document.querySelector(".dashboard").getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top - 28, behavior: 'instant' });
  });
  await d.waitForTimeout(1500);
  await d.screenshot({ path: path.join(RAW, "desktop-dashboard.png") });

  // Close-ups from the same desktop state.
  await d.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await d.waitForTimeout(600);
  await d.screenshot({ path: path.join(RAW, "stats.png"), clip: await union(d, [".hero-stats"], 2) });
  // Real counts and labels from the page, filled into the compositions.
  const facts = await d.evaluate(() => {
    const values = [...document.querySelectorAll(".hero-stats .metric-value")].map((e) => e.textContent.trim());
    return { models: values[0], frontier: values[1], index: document.querySelector(".data-badge").textContent.trim() };
  });
  require("fs").writeFileSync(path.join(RAW, "facts.json"), JSON.stringify(facts, null, 2) + "\n");
  await d.locator(".picker-panel").scrollIntoViewIfNeeded();
  await d.evaluate(() => window.scrollBy({ top: -20, behavior: 'instant' }));
  await d.waitForTimeout(400);
  await d.screenshot({ path: path.join(RAW, "priorities.png"), clip: await union(d, [".picker-heading", ".preset-grid", ".priority-list"], 14) });
  await d.locator(".shortlist").scrollIntoViewIfNeeded();
  await d.waitForTimeout(400);
  await d.screenshot({ path: path.join(RAW, "best-match.png"), clip: await union(d, [".winner-card"], 0) });

  // Phone: the model directory filtered to frontier models.
  const m = await open(browser, { width: 390, height: 844 }, { isMobile: true, hasTouch: true });
  await m.getByRole("button", { name: "Frontier", exact: true }).click();
  await m.waitForTimeout(600);
  await m.evaluate(() => {
    const top = document.querySelector(".directory").getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + 4, behavior: 'instant' });
  });
  await m.waitForTimeout(800);
  await m.screenshot({ path: path.join(RAW, "phone-directory.png") });

  await browser.close();
})();
