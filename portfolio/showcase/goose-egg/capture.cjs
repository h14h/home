// Captures fresh DPR-2 screenshots of Goose Egg (live or BASE_URL) into ./raw.
const path = require("path");
const { chromium } = require("/home/h14h/code/chicago-results/node_modules/playwright-core");
const TARGET_URL = process.env.BASE_URL || "https://goose-egg.h14h.com/";
const raw = (f) => path.join(__dirname, "raw", f);

async function ready(page) {
  await page.waitForSelector("[data-player]");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  await page.evaluate(() =>
    Promise.all(
      [...document.images]
        .filter((i) => i.getBoundingClientRect().top < innerHeight)
        .map((i) => i.decode().catch(() => {}))
    )
  );
  await page.waitForTimeout(300);
}

(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: true,
    args: ["--no-sandbox"],
  });

  // 1. Desktop light mode: regular-season enriched leaderboard + controls crop
  const desk = await browser.newContext({
    viewport: { width: 1360, height: 860 },
    deviceScaleFactor: 2,
    colorScheme: "light",
  });
  let p = await desk.newPage();
  await p.goto(TARGET_URL, { waitUntil: "networkidle" });
  await ready(p);
  await p.locator('[data-theme-value="light"]').click();
  await p.waitForTimeout(150);
  // Season tabs (postseason selected, with live dot if active)
  await p.locator(".tabs").screenshot({ path: raw("tabs.png") });
  // Regular-season board, desktop Light mode
  await p.click("#regular-tab");
  await ready(p);
  await p.screenshot({ path: raw("desktop-regular.png") });
  await p.close();
  await desk.close();

  // 2. Search + CSV export at compact tablet width (light)
  const tab = await browser.newContext({
    viewport: { width: 780, height: 900 },
    deviceScaleFactor: 2,
    colorScheme: "light",
  });
  p = await tab.newPage();
  await p.goto(TARGET_URL, { waitUntil: "networkidle" });
  await ready(p);
  await p.locator('[data-theme-value="light"]').click();
  await p.click("#regular-tab");
  await p.fill("#search", "SD");
  await ready(p);
  await p.locator("#search").blur();
  const tb = await p.locator(".table-toolbar").boundingBox();
  const rows = await p.locator("#leaders tr").nth(1).boundingBox();
  await p.screenshot({
    path: raw("search.png"),
    clip: {
      x: tb.x - 10,
      y: tb.y - 10,
      width: tb.width + 20,
      height: rows.y + rows.height - tb.y + 16,
    },
  });
  await p.close();
  await tab.close();

  // 3. Scoring rules list close-up (light)
  const narrow = await browser.newContext({
    viewport: { width: 660, height: 900 },
    deviceScaleFactor: 2,
    colorScheme: "light",
  });
  p = await narrow.newPage();
  await p.goto(TARGET_URL, { waitUntil: "networkidle" });
  await ready(p);
  await p.locator('[data-theme-value="light"]').click();
  await p.click('.header a[href="#scoring-rules"]');
  await p.waitForFunction(() => document.getElementById("rules-dialog").open);
  await p.waitForTimeout(250);
  const ol = await p.locator("#rules-dialog .rules").boundingBox();
  await p.screenshot({
    path: raw("rules-list.png"),
    clip: { x: ol.x - 16, y: ol.y - 14, width: ol.width + 20, height: ol.height + 24 },
  });
  await p.close();
  await narrow.close();

  // 4. Inning-by-inning records dialog (with SV/HLD/K/ERA stat strip, light)
  const dlg = await browser.newContext({
    viewport: { width: 1440, height: 740 },
    deviceScaleFactor: 2,
    colorScheme: "light",
  });
  p = await dlg.newPage();
  await p.goto(TARGET_URL, { waitUntil: "networkidle" });
  await ready(p);
  await p.locator('[data-theme-value="light"]').click();
  await p.click("#regular-tab");
  await ready(p);
  await p.locator("[data-player]").first().click();
  await p.waitForTimeout(350);
  await p.locator("#player-dialog").screenshot({ path: raw("dialog.png") });
  await p.close();
  await dlg.close();

  // 5. Phone view (iPhone 13 mini 375x812) in DARK mode to showcase both Light + Dark themes!
  const phone = await browser.newContext({
    viewport: { width: 375, height: 812 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
  });
  p = await phone.newPage();
  await p.goto(TARGET_URL, { waitUntil: "networkidle" });
  await ready(p);
  await p.locator('[data-theme-value="dark"]').click();
  await p.click("#regular-tab");
  await ready(p);
  await p.screenshot({ path: raw("mobile-dark.png") });
  await p.close();
  await phone.close();

  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
