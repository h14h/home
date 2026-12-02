// Renders compose.html to an exact 1600x1000 showcase.png; render.sh encodes it to ../../shots/goose-egg.webp.
const path = require("path");
const { chromium } = require("/home/h14h/code/chicago-results/node_modules/playwright-core");
(async () => {
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  await page.goto("file://" + path.join(__dirname, "compose.html"), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await page.screenshot({ path: path.join(__dirname, "showcase.png"), clip: { x: 0, y: 0, width: 1600, height: 1000 } });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
