// Renders showcase.html (1600x1000) to ../../shots/feddup.webp (quality 0.85).
// Usage: node render.cjs [--png out.png]   (uses raw/ captures; run capture.cjs first for fresh ones)
const { chromium } = require("/home/h14h/code/chicago-results/node_modules/playwright-core");
const fs = require("fs");
const path = require("path");
const OUT = path.resolve(__dirname, "../../shots/feddup.webp");
const pngArg = process.argv.indexOf("--png");

(async () => {
  const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
  const p = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  await p.goto("file://" + path.join(__dirname, "showcase.html"), { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  const png = await p.screenshot({ type: "png" });
  if (pngArg > 0) fs.writeFileSync(process.argv[pngArg + 1], png);

  // Encode WebP with Chrome's encoder (no cwebp/ImageMagick on this host).
  const enc = await b.newPage();
  const dataUrl = await enc.evaluate(async (b64) => {
    const img = new Image();
    img.src = "data:image/png;base64," + b64;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext("2d").drawImage(img, 0, 0);
    return c.toDataURL("image/webp", 0.85);
  }, png.toString("base64"));
  const buf = Buffer.from(dataUrl.split(",")[1], "base64");
  fs.writeFileSync(OUT, buf);
  console.log(`${OUT} ${(buf.length / 1024).toFixed(0)}KB`);
  await b.close();
})();
