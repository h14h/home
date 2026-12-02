// Captures fresh DPR-2 screenshots of the LIVE site into ./raw/
const path = require("path");
const { chromium } = require("/home/h14h/code/chicago-results/node_modules/playwright-core");
const URL = "https://pizza.h14h.com/";
const out = (f) => path.join(__dirname, "raw", f);
const settle = (p, ms = 900) => p.waitForTimeout(ms);
(async () => {
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
  const errors = [];
  const ctxD = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const d = await ctxD.newPage();
  d.on("pageerror", (e) => errors.push(e.message));
  await d.goto(URL, { waitUntil: "networkidle" });
  await d.evaluate(() => document.fonts.ready);

  // Desktop: the ladder at rung 4 (Deep dish), sticky thickness gauge on top
  await d.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; document.getElementById("deep-dish").scrollIntoView(); });
  await settle(d);
  await d.screenshot({ path: out("desktop-deep-dish.png") });

  // Close-up: thickness scrubber dragged to rung 5 (Stuffed)
  await d.evaluate(() => window.scrollTo(0, 0));
  const range = d.locator("#scrub-range");
  await range.focus();
  for (let i = 0; i < 4; i++) await d.keyboard.press("ArrowRight");
  await d.mouse.move(0, 0);
  await range.evaluate((el) => el.blur());
  await settle(d);
  await d.locator(".scrub-panel").screenshot({ path: out("scrubber-stuffed.png") });

  // Close-up: party cut vs wedges, wedge toggled on
  await d.locator('#cut [data-cut="wedge"]').click();
  await d.mouse.move(0, 0);
  await d.locator('#cut [data-cut="wedge"]').evaluate((el) => el.blur());
  await settle(d, 300);
  await d.locator("#cut").screenshot({ path: out("party-cut-wedges.png") });
  await d.locator('#cut [data-cut="party"]').click();
  await d.locator('#cut [data-cut="party"]').evaluate((el) => el.blur());
  await settle(d, 300);
  await d.locator("#cut").screenshot({ path: out("party-cut-squares.png") });

  // Close-up: "So what did you order?" with one slip opened (desktop, two columns).
  // The sticky rung gauge is unstuck for this crop only, so it doesn't cover the heading.
  await d.addStyleTag({ content: ".gauge{position:relative !important}" });
  await d.locator(".slip").nth(2).locator("summary").click();
  await d.mouse.move(0, 0);
  await d.evaluate(() => document.activeElement && document.activeElement.blur());
  await settle(d, 300);
  const box = await d.evaluate(() => {
    const sec = document.getElementById("what-did-you-order");
    const r = sec.getBoundingClientRect();
    const last = document.querySelectorAll(".slip")[3].getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(sec).paddingTop);
    return { x: r.x + 24, y: r.y + window.scrollY + pad - 24, w: r.width - 48, h: last.bottom - r.top - pad + 48 };
  });
  await d.screenshot({ path: out("order-slips.png"), fullPage: true, clip: { x: box.x, y: box.y, width: box.w, height: box.h } });

  // Phone: landing view
  const ctxM = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  const m = await ctxM.newPage();
  m.on("pageerror", (e) => errors.push(e.message));
  await m.goto(URL, { waitUntil: "networkidle" });
  await m.evaluate(() => document.fonts.ready);
  await settle(m, 500);
  await m.screenshot({ path: out("phone-hero.png") });
  // Phone: a rung, with sticky gauge
  await m.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; document.getElementById("stuffed").scrollIntoView(); });
  await settle(m);
  await m.screenshot({ path: out("phone-stuffed.png") });

  await browser.close();
  console.log(errors.length ? "page errors: " + errors.join("; ") : "captured, no page errors");
})();
