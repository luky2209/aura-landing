import { chromium } from "playwright";
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(new URL("../package.json", import.meta.url));
const sharp = require("sharp");

const ROOT = dirname(fileURLToPath(import.meta.url));
const BASE = "http://127.0.0.1:5173";
const browser = await chromium.launch({ headless: true });

const lum = (r, g, b) => {
  const f = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

async function regionLum(page, box) {
  const buffer = await page.screenshot({
    clip: { x: box.x, y: box.y, width: box.width, height: box.height },
  });
  const { data, info } = await sharp(buffer).greyscale().raw().toBuffer({ resolveWithObject: true });
  let sum = 0;
  const values = [];
  for (let i = 0; i < data.length; i += 1) {
    sum += data[i];
    values.push(data[i]);
  }
  values.sort((a, b) => a - b);
  return {
    mean: sum / values.length,
    p10: values[Math.floor(values.length * 0.1)],
    p50: values[Math.floor(values.length * 0.5)],
    p95: values[Math.floor(values.length * 0.95)],
    max: values[values.length - 1],
    w: info.width,
    h: info.height,
  };
}

for (const viewport of [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 },
]) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 2,
    isMobile: viewport.width < 768,
    hasTouch: viewport.width < 768,
    locale: "es-AR",
  });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);

  const boxes = await page.evaluate(() => {
    const pick = (selector) => {
      const rect = document.querySelector(selector).getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    };
    return {
      kicker: pick(".portal__kicker"),
      tagline: pick(".portal__tagline"),
      word: pick(".portal__word"),
      top: pick(".portal__top"),
      bottom: pick(".portal__bottom"),
    };
  });

  await page.evaluate(() => {
    document
      .querySelectorAll(".portal__center *")
      .forEach((el) => (el.style.visibility = "hidden"));
  });
  await page.waitForTimeout(200);

  const out = {};
  for (const [key, box] of Object.entries(boxes)) {
    out[key] = await regionLum(page, box);
  }

  writeFileSync(
    `${ROOT}/contrast-${viewport.name}.json`,
    JSON.stringify(out, null, 2),
  );

  for (const [key, value] of Object.entries(out)) {
    const bg = value.p95;
    const bgL = lum(bg, bg, bg);
    const alpha = key === "kicker" ? 0.72 : key === "tagline" ? 0.78 : 1;
    const text = 244 * alpha + bg * (1 - alpha);
    const unit = 242 * alpha + bg * (1 - alpha);
    const cr = ratio(lum(text, text, unit), bgL);
    console.log(
      viewport.name,
      key.padEnd(8),
      `bg mean=${value.mean.toFixed(0)} p50=${value.p50} p95=${value.p95}`,
      `CR(p95)≈${cr.toFixed(2)}`,
    );
  }

  await context.close();
}

await browser.close();
