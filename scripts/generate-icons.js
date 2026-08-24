const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const svg = fs.readFileSync(path.join(__dirname, "../public/icon.svg"));

async function main() {
  const base = sharp(svg);

  await base.resize(192, 192).png().toFile(path.join(__dirname, "../public/icon-192.png"));
  await base.resize(512, 512).png().toFile(path.join(__dirname, "../public/icon-512.png"));
  // Maskable icon: ensure main content sits in the central 80% safe zone.
  // We reuse the same SVG; it is visually centered.
  await base.resize(512, 512).png().toFile(path.join(__dirname, "../public/icon-maskable.png"));

  console.log("Icons generated.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
