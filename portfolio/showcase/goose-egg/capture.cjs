// Captures fresh DPR-2 screenshots of the live https://goose-egg.h14h.com into ./raw.
const path = require("path");
const { chromium } = require("/home/h14h/code/chicago-results/node_modules/playwright-core");
const URL = "https://goose-egg.h14h.com/";
const raw = (f) => path.join(__dirname, "raw", f);
async function ready(page) {
  await page.waitForSelector("[data-player]");
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].filter((i) => i.getBoundingClientRect().top < innerHeight).map((i) => i.decode().catch(() => {}))));
  await page.waitForTimeout(400);
}
(async () => {
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
  const desk = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  let p = await desk.newPage();
  await p.goto(URL, { waitUntil: "networkidle" });
  await ready(p);
  // Season toggle (postseason selected, with live dot).
  await p.locator(".tabs").screenshot({ path: raw("tabs.png") });
  // Regular-season board, desktop.
  await p.click("#regular-tab");
  await ready(p);
  await p.screenshot({ path: raw("desktop-regular.png") });
  await p.close();
  // Search + CSV export and scoring rules, at a compact tablet width.
  const tab = await browser.newContext({ viewport: { width: 760, height: 900 }, deviceScaleFactor: 2 });
  p = await tab.newPage();
  await p.goto(URL, { waitUntil: "networkidle" });
  await ready(p);
  await p.click("#regular-tab");
  await p.fill("#search", "SD");
  await ready(p);
  await p.locator("#search").blur();
  const tb = await p.locator(".table-toolbar").boundingBox();
  const rows = await p.locator("#leaders tr").nth(2).boundingBox();
  await p.screenshot({ path: raw("search.png"), clip: { x: tb.x - 12, y: tb.y - 12, width: tb.width + 24, height: rows.y + rows.height - tb.y + 12 } });
  await p.fill("#search", "");
  await p.evaluate(() => { document.getElementById("methodology").open = true; });
  await p.locator("#methodology").scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  await p.close();
  // Scoring rules list alone, narrow enough to read in a close-up.
  const narrow = await browser.newContext({ viewport: { width: 660, height: 900 }, deviceScaleFactor: 2 });
  p = await narrow.newPage();
  await p.goto(URL, { waitUntil: "networkidle" });
  await ready(p);
  await p.evaluate(() => { document.getElementById("methodology").open = true; });
  await p.locator("#methodology").scrollIntoViewIfNeeded();
  await p.waitForTimeout(300);
  const ol = await p.locator(".rules").boundingBox();
  const note = await p.locator(".methodology-body p").boundingBox();
  await p.screenshot({ path: raw("rules-list.png"), clip: { x: ol.x - 16, y: ol.y - 14, width: ol.width + 20, height: note.y + note.height - ol.y + 26 } });
  await p.close();
  // Inning-by-inning records dialog for the regular-season leader.
  const dlg = await browser.newContext({ viewport: { width: 1440, height: 700 }, deviceScaleFactor: 2 });
  p = await dlg.newPage();
  await p.goto(URL, { waitUntil: "networkidle" });
  await ready(p);
  await p.click("#regular-tab");
  await ready(p);
  await p.locator("[data-player]").first().click();
  await p.waitForTimeout(400);
  await p.locator("#player-dialog").screenshot({ path: raw("dialog.png") });
  await p.close();
  // Phone view, postseason board.
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  p = await phone.newPage();
  await p.goto(URL, { waitUntil: "networkidle" });
  await ready(p);
  await p.screenshot({ path: raw("mobile-postseason.png") });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
