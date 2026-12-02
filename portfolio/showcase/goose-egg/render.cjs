// Renders a composition to an exact-size PNG.
//   node render.cjs                      compose.html    -> showcase.png (1600x1000)
//   node render.cjs compose-og.html og-image.png 1200 630
const path = require("path");
const { chromium } = require("/home/h14h/code/chicago-results/node_modules/playwright-core");
const [html = "compose.html", out = "showcase.png", w = "1600", h = "1000"] = process.argv.slice(2);
const width = Number(w), height = Number(h);
(async () => {
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.goto("file://" + path.join(__dirname, html), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await page.screenshot({ path: path.join(__dirname, out), clip: { x: 0, y: 0, width, height } });
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
