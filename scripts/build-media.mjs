import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const SOURCE = path.join(ROOT, "media-source");
const OUTPUT = path.join(ROOT, "public", "media");

const ASSETS = [
  { name: "fruit-burst", widths: [640, 960, 1440] },
  { name: "can-front", widths: [480, 720, 1080] },
  { name: "can-back", widths: [480, 720, 1080] },
  { name: "flavour-hyper-berry", widths: [480, 720, 1080] },
  { name: "flavour-cyber-mint", widths: [480, 720, 1080] },
];

const kb = (bytes) => `${Math.round(bytes / 1024)} kB`;

await mkdir(OUTPUT, { recursive: true });

for (const asset of ASSETS) {
  const input = path.join(SOURCE, `${asset.name}.jpg`);

  for (const width of asset.widths) {
    const output = path.join(OUTPUT, `${asset.name}-${width}.webp`);
    await sharp(input)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82, effort: 5, smartSubsample: true })
      .toFile(output);

    const info = await stat(output);
    console.log(`${path.basename(output)}  ${kb(info.size)}`);
  }
}

const ogOutput = path.join(OUTPUT, "og-aura.jpg");
await sharp(path.join(SOURCE, "fruit-burst.jpg"))
  .resize(1200, 630, { fit: "cover", position: "centre" })
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(ogOutput);

const ogInfo = await stat(ogOutput);
console.log(`${path.basename(ogOutput)}  ${kb(ogInfo.size)}`);
