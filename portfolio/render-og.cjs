#!/usr/bin/env node
// Renders 1200x630 Open Graph images for both portfolio.h14h.com (og.png)
// and h14h.com (h14h-og.png) using the live fleet-theme stylesheet.
const fs = require("fs");
const path = require("path");
const { chromium } = require("/home/h14h/code/goose-egg/node_modules/@playwright/test");

const dir = __dirname;

(async () => {
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });

  // 1. portfolio.h14h.com OG card (1200x630, all 6 cards cleanly framed)
  const p1 = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await p1.goto(`file://${path.join(dir, "index.html")}`, { waitUntil: "networkidle" });
  await p1.addStyleTag({
    content: `
      body { padding: 20px 28px 20px !important; overflow: hidden !important; }
      .wrap { max-width: none !important; margin: 0 !important; }
      header { margin-bottom: 14px !important; display: flex !important; flex-direction: row-reverse !important; align-items: baseline !important; justify-content: space-between !important; gap: 16px !important; }
      .crumb { font-size: 14px !important; margin: 0 !important; }
      h1 { font-size: 28px !important; margin: 0 !important; }
      .lede, footer, .palette-bar { display: none !important; }
      .grid { grid-template-columns: repeat(3, 1fr) !important; gap: 14px !important; }
      .card { border-radius: 6px !important; overflow: hidden !important; }
      .card-bar { padding: 5px 10px !important; font-size: 11px !important; }
      .shot { aspect-ratio: 16 / 10 !important; width: 100% !important; height: auto !important; display: block !important; }
      .meta { display: none !important; }
    `,
  });
  await p1.evaluate(() => {
    document.querySelectorAll("img").forEach((img) => { img.loading = "eager"; });
  });
  await p1.waitForTimeout(1200);
  await p1.screenshot({ path: path.join(dir, "og.png") });
  await p1.close();

  // 2. h14h.com OG card (1200x630 neofetch business card scaled cleanly for link previews)
  const p2 = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const profileHtml = fs
    .readFileSync(path.join(dir, "..", "weblog", "profile.html"), "utf8")
    .replace("{{CSS}}", fs.readFileSync(path.join(dir, "..", "weblog", "profile.css"), "utf8"));
  await p2.setContent(profileHtml, { waitUntil: "networkidle" });
  await p2.addStyleTag({
    content: `
      :root { --font-size: 28px !important; --line-height: 1.5em !important; }
      body { overflow: hidden !important; }
      main.h-card { padding: 0 !important; justify-content: center !important; }
      .neofetch { transform: scale(1); }
      .ascii-art {
        width: calc(var(--line-height) * 4) !important;
        height: calc(var(--line-height) * 7) !important;
        margin-right: 44px !important;
      }
      .palette { margin-top: 28px !important; }
      .colors { --palette-base: 32px !important; }
    `,
  });
  await p2.waitForTimeout(800);
  await p2.screenshot({ path: path.join(dir, "h14h-og.png") });
  await p2.close();

  await browser.close();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
