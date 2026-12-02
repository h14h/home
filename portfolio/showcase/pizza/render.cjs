// Renders a composition page to an exact-size PNG.
//   node render.cjs          compose.html    -> showcase.png    (1600x1000, portfolio card)
//   node render.cjs og       compose-og.html -> showcase-og.png (1200x630, social/OG image)
const path = require("path");
const { chromium } = require("/home/h14h/code/chicago-results/node_modules/playwright-core");
const og = process.argv[2] === "og";
const [src, out, width, height] = og
  ? ["compose-og.html", "showcase-og.png", 1200, 630]
  : ["compose.html", "showcase.png", 1600, 1000];
(async () => {
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.goto("file://" + path.join(__dirname, src), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await page.screenshot({ path: path.join(__dirname, out), clip: { x: 0, y: 0, width, height } });
  await browser.close();
})();
