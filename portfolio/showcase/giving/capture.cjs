// Fresh captures of the LIVE https://giving.h14h.com for the portfolio showcase.
//
// Drives the real flow end to end with one throwaway exchange ("Cookie Swap Crew"):
//   host creates it -> guests open the invite link, pick a name and set a PIN ->
//   wishlists -> host controls -> live countdown draw -> unwrap -> Elf Mail ->
//   host deletes the exchange -> the invite link shows the not-found screen.
//
// Secrets: the invite and host links live in memory only. Every capture that shows
// a link has its token masked in the page before the screenshot, and each capture's
// visible text is checked for the room id. Nothing secret is written to disk.
//
// Each run creates ONE exchange (the site allows 6 per visitor per hour) and always
// deletes it in `finally`, even if a step fails.
const fs = require("fs");
const path = require("path");
const { chromium } = require("/home/h14h/code/chicago-results/node_modules/playwright-core");

const SITE = process.env.SITE_URL || "https://giving.h14h.com/";
const RAW = path.join(__dirname, "raw");
fs.mkdirSync(RAW, { recursive: true });

const TITLE = "Cookie Swap Crew";
const PIN = "4827";
const WISH = {
  Holly: "Vanilla bean paste\nA cozy cardigan (M)\nAny Smitten Kitchen cookbook",
  Jasper: "Cast iron skillet (10 inch)\nWool hiking socks, size L\nA good mystery novel",
  Noel: "Fancy sprinkles\nPatterned rolling pin\nPeppermint bark",
  Ivy: "A pothos or any easy houseplant\nSmall watering can\nSpicy chai tea",
  Rudy: "Wingspan or Cascadia board game\nDark chocolate",
  Clara: "Gingerbread house kit\nFuzzy slippers (size 8)\nJazz vinyl",
};
// Jasper's anonymous Elf Mail with whoever he draws: question, their reply, his follow-up.
const ELF = {
  Holly: ["Hi Holly! Any favorite color for a cardigan?", "Forest green, always! Thank you, Santa.", "Noted. Wrapping paper is ready."],
  Noel: ["Hi Noel! Classic rainbow sprinkles, or something fancy?", "Fancy, please! Gold stars are my favorite.", "Noted. Wrapping paper is ready."],
  Ivy: ["Hi Ivy! Which chai do you like best: spicy or sweet?", "Spicy, always! And thank you, Santa.", "Noted. Wrapping paper is ready."],
  Rudy: ["Hi Rudy! Do you already own Wingspan?", "Not yet! Cascadia is already on my shelf.", "Noted. Wrapping paper is ready."],
  Clara: ["Hi Clara! Gingerbread house, or a whole village?", "A whole village would be a dream!", "Noted. Wrapping paper is ready."],
};
const AVATAR = { Jasper: 1, Noel: 2, Ivy: 3, Rudy: 4, Clara: 6 };

const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const MASK = "••••••••••••";

let roomId = null;
let inviteUrl = null;
let hostUrl = null;

async function newCtx(browser, opts, { snow = false, state } = {}) {
  const ctx = await browser.newContext({ ...opts, storageState: state });
  await ctx.addInitScript((on) => {
    try { localStorage.setItem("santa_live_snow", on ? "on" : "off"); } catch {}
  }, snow);
  return ctx;
}

// Replace link tokens in any visible link field, then make sure the room id is nowhere on screen.
async function maskLinks(page) {
  await page.evaluate((mask) => {
    for (const el of document.querySelectorAll("input")) {
      const v = el.value || "";
      if (!/\/r\//.test(v)) continue;
      el.value = v.replace(/\/r\/[^#\s]+/, "/r/" + mask).replace(/#host=.*/, "#host=" + mask);
    }
  }, MASK);
}
async function assertNoSecrets(page, name) {
  const leaked = await page.evaluate((id) => {
    const text = document.body.innerText;
    const values = [...document.querySelectorAll("input, textarea")].map((el) => el.value).join("\n");
    return text.includes(id) || values.includes(id);
  }, roomId);
  if (leaked) throw new Error(`room id visible in ${name}; refusing to save it`);
}
async function shot(page, name, opts = {}) {
  await maskLinks(page);
  await assertNoSecrets(page, name);
  const { el, ...rest } = opts;
  const file = path.join(RAW, name + ".png");
  if (el) await page.locator(el).screenshot({ path: file, ...rest });
  else await page.screenshot({ path: file, ...rest });
  console.log("captured", name);
}

async function openRoom(page, url = inviteUrl) {
  await page.goto(url);
  await page.waitForSelector("#room-view:not(.hidden)");
  await page.waitForTimeout(700);
}
async function showMatch(page) {
  if (await page.isVisible("#unwrap-gift-btn")) {
    await page.click("#unwrap-gift-btn");
    await page.waitForSelector("#match-visible-content", { state: "visible" });
    await page.waitForTimeout(900);
  }
  if (await page.isVisible("#show-match-btn")) await page.click("#show-match-btn");
  await page.waitForSelector("#elf-mail-section", { state: "visible" });
}
async function saveWishlist(page, text) {
  await page.fill("#my-wishlist-input", text);
  await page.click("#save-profile-btn");
  await page.waitForTimeout(700);
}
async function sendElf(page, tab, text) {
  await page.click(tab);
  await page.fill("#elf-mail-input", text);
  await page.click("#elf-send-btn");
  await page.waitForTimeout(900);
}

async function deleteRoom(browser) {
  const ctx = await newCtx(browser, DESKTOP);
  const page = await ctx.newPage();
  await openRoom(page, hostUrl);
  await page.click("#open-host-btn");
  await page.waitForSelector("#host-controls-section:not(.hidden)");
  await page.locator("#host-delete-room-btn").scrollIntoViewIfNeeded();
  page.once("dialog", (d) => d.accept(TITLE));
  await page.click("#host-delete-room-btn");
  await page.waitForSelector("#missing-view:not(.hidden)");
  await ctx.close();
  // A brand-new visitor with the old invite link gets the not-found screen.
  const check = await newCtx(browser, DESKTOP);
  const p = await check.newPage();
  await p.goto(inviteUrl);
  await p.waitForSelector("#missing-view:not(.hidden)", { timeout: 15000 });
  const heading = (await p.locator("#missing-view h1, #missing-view h2").first().textContent()).trim();
  await p.screenshot({ path: path.join(RAW, "deleted-check.png") });
  await check.close();
  console.log(`deleted the exchange; the invite link now shows "${heading}"`);
}

(async () => {
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
  const facts = {};
  try {
    // 1. Host creates the exchange.
    const hostCtx = await newCtx(browser, DESKTOP);
    const host = await hostCtx.newPage();
    await host.goto(SITE);
    await host.fill("#create-title", TITLE);
    await host.fill("#create-host-name", "Holly");
    await host.fill("#create-names", "Jasper\nNoel\nIvy\nRudy\nClara");
    await host.fill("#create-budget", "$25");
    await host.fill("#create-date", "2026-12-19");
    await host.click("#create-submit-btn");
    await host.waitForSelector("#created-panel:not([hidden])");
    inviteUrl = await host.inputValue("#created-invite-url");
    hostUrl = await host.inputValue("#created-host-url");
    roomId = new URL(inviteUrl).pathname.split("/").pop();
    await host.waitForTimeout(400);
    await shot(host, "invite-links", { el: "#created-panel" });

    // 2. Host opens the room and adds a wishlist.
    await openRoom(host, hostUrl);
    await saveWishlist(host, WISH.Holly);

    // 3. Guests open the invite link in their own browsers, pick a name, set a PIN.
    const guests = {};
    for (const name of ["Jasper", "Noel", "Ivy", "Rudy", "Clara"]) {
      const ctx = await newCtx(browser, name === "Jasper" ? PHONE : DESKTOP);
      const page = await ctx.newPage();
      await openRoom(page);
      await page.locator("#stockings-grid").getByText(name, { exact: true }).first().click();
      await page.waitForSelector("#claim-pin-input", { state: "visible" });
      await page.fill("#claim-pin-input", PIN);
      await page.locator("#claim-avatar-picker button").nth(AVATAR[name]).click();
      if (name === "Jasper") {
        await page.waitForTimeout(300);
        await shot(page, "claim-pin", { el: "#claim-modal [data-dialog-backdrop] > div" });
      }
      await page.click("#claim-submit-btn");
      await page.waitForSelector("#claim-modal", { state: "hidden" });
      await page.waitForTimeout(600);
      await saveWishlist(page, WISH[name]);
      guests[name] = { ctx, page };
    }

    // 4. Host controls, before the draw.
    await host.reload();
    await host.waitForSelector("#room-view:not(.hidden)");
    await host.click("#open-host-btn");
    await host.waitForSelector("#host-controls-section:not(.hidden)");
    await host.waitForTimeout(500);
    facts.expiry = (await host.textContent("#host-expiry-note")).trim();
    await shot(host, "host-panel", { el: "#host-modal [data-dialog-backdrop] > div" });

    // 5. Live countdown draw, watched on Jasper's phone and Noel's laptop.
    const jasper = guests.Jasper.page;
    const noel = guests.Noel.page;
    await host.click("#host-draw-live-btn");
    await jasper.waitForSelector("#countdown-overlay:not(.hidden)", { timeout: 8000 });
    await jasper.waitForTimeout(1300);
    await shot(jasper, "phone-countdown");
    await jasper.waitForSelector("#countdown-overlay.hidden", { state: "attached", timeout: 15000 });
    await noel.waitForSelector("#unwrap-gift-btn", { state: "visible", timeout: 10000 });
    await noel.waitForTimeout(800);
    await noel.evaluate(() => window.scrollTo(0, 0));
    await shot(noel, "desktop-wrapped");

    // 6. Jasper unwraps on his phone in dark mode, snow on.
    const jasperState = await guests.Jasper.ctx.storageState();
    const darkCtx = await newCtx(browser, { ...PHONE, colorScheme: "dark" }, { snow: true, state: jasperState });
    const dark = await darkCtx.newPage();
    await openRoom(dark);
    await dark.click("#unwrap-gift-btn");
    await dark.waitForSelector("#match-visible-content", { state: "visible" });
    const giftee = (await dark.textContent("#match-name")).trim();
    await dark.evaluate(() => {
      const card = document.querySelector("#me-match-card");
      window.scrollTo(0, card.getBoundingClientRect().top + window.scrollY - 250);
    });
    await dark.waitForTimeout(650);
    await shot(dark, "phone-reveal-dark");
    facts.giftee = giftee;

    // 7. Anonymous Elf Mail between Jasper and his giftee.
    const [q, a, f] = ELF[giftee];
    const gifteePage = giftee === "Holly" ? host : guests[giftee].page;
    if (giftee === "Holly") await openRoom(host);
    await sendElf(dark, "#elf-tab-giftee", q);
    await showMatch(gifteePage);
    await sendElf(gifteePage, "#elf-tab-santa", a);
    await sendElf(dark, "#elf-tab-giftee", f);
    await gifteePage.click("#elf-tab-santa");
    await gifteePage.waitForTimeout(800);
    await gifteePage.locator("#elf-mail-section").scrollIntoViewIfNeeded();
    await shot(gifteePage, "elf-mail", { el: "#elf-mail-section" });
    await dark.click("#elf-tab-giftee");
    await dark.locator("#elf-mail-section").scrollIntoViewIfNeeded();
    await dark.waitForTimeout(500);
    await shot(dark, "phone-elf-dark");

    fs.writeFileSync(path.join(RAW, "facts.json"), JSON.stringify(facts, null, 2) + "\n");
    console.log("facts", facts);
  } finally {
    if (hostUrl) await deleteRoom(browser);
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
