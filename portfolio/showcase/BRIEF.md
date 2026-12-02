# Portfolio showcase images

Each card on https://portfolio.h14h.com shows one image per site. Instead of a
plain screenshot, each image is an advertising-quality showcase tailored to
that site. It should communicate as much as possible about what the site does
and its specific features in a single image.

## Output (per site)

- Final image: `~/code/home/portfolio/shots/<subdomain>.webp`
  (overwrite the existing one). Exactly 1600x1000 (16:10), WebP quality ~85,
  ideally under 250KB. The card shows it with `object-fit: cover` at 16:10, so
  nothing important should depend on cropping.
- Reproducible source: `~/code/home/portfolio/showcase/<subdomain>/`. Include the
  composition source (HTML/CSS or an ImageMagick script), the raw screenshots
  it uses, and a `render.sh` (or `render.cjs`) that regenerates the final image
  from scratch. Keep raw captures reasonably small (PNG at DPR 2 is fine; no
  huge full-page dumps unless used).
- Do NOT deploy the portfolio or edit `portfolio/index.html`. Do not commit; the
  main session integrates and deploys.

## Composition guidelines

- Build it as an HTML/CSS page rendered at exactly 1600x1000 with playwright-core
  (`/home/h14h/code/chicago-results/node_modules/playwright-core`,
  `chromium.launch({ executablePath: "/usr/bin/google-chrome" })`), or with
  ImageMagick if available. HTML/CSS is usually easier for type and layout.
- Use fresh, real captures of the LIVE site (after any polish), at device scale
  factor 2: a desktop view, a phone view in a slim, tasteful device frame, plus
  2-4 cropped close-ups of the site's distinctive features, each with a short
  label (2-6 words) explaining what it shows. Drive the UI (click, type,
  scroll, toggle) to capture real states that show off features, not only the
  landing view.
- Include the site's name, a one-line pitch, and its URL (`<subdomain>.h14h.com`).
- Use the site's OWN palette, fonts and visual identity, not Henry's h14h
  terminal theme. It should look like a polished product marketing shot:
  layered composition, depth (soft shadows, slight overlap or rotation if it
  helps), generous margins, strong hierarchy.
- It must read at thumbnail size (~520px wide on the portfolio grid): big
  headline, few words, clear focal point. And it should reward a closer look at
  full size.
- Never invent data, features, reviews, or claims. Show only real UI and real
  content from the live site.
- Look at your render critically (Read the PNG), iterate until it's genuinely
  good, and check it again at ~520px wide.

## Report back (concise)

- Absolute path of the final image, and the source folder
- One or two lines on the composition and which features it highlights
- Suggested `alt` text for the portfolio card (one sentence)
