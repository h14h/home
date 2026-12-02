// Renders a composition page to an exact-size PNG.
//   node render.cjs                      compose.html -> showcase.png (1600x1000)
//   node render.cjs compose-og.html og.png 1200 630
// Counts captured from the live page (raw/facts.json) fill [data-fact] spans.
const fs = require("fs");
const path = require("path");
const { chromium } = require("/home/h14h/code/chicago-results/node_modules/playwright-core");
const [page = "compose.html", out = "showcase.png", w = "1600", h = "1000"] = process.argv.slice(2);
const width = Number(w);
const height = Number(h);
(async () => {
  const facts = JSON.parse(fs.readFileSync(path.join(__dirname, "raw/facts.json"), "utf8"));
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
  const tab = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await tab.goto("file://" + path.join(__dirname, page), { waitUntil: "networkidle" });
  await tab.evaluate((f) => {
    for (const el of document.querySelectorAll("[data-fact]")) {
      const value = f[el.dataset.fact];
      if (value === undefined) throw new Error("missing fact " + el.dataset.fact);
      el.textContent = value;
    }
  }, facts);
  await tab.evaluate(() => document.fonts.ready);
  await tab.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
  await tab.screenshot({ path: path.join(__dirname, out), clip: { x: 0, y: 0, width, height } });
  await browser.close();
})();
