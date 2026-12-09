// Genera la imagen social por defecto (og:image / twitter:image): JPG 1200×630
// recortado desde la foto de la fachada de la Pousada (la misma del hero de la Home).
//
// Para regenerar:  node scripts/generate-og-image.mjs
// La ruta de salida es la que usa `defaultOgImage` en i18n/seo.ts.
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const SRC = "public/images/real/home/pousada-cataratas-foz-do-iguacu-fachada.webp";
const OUT_DIR = "public/images/og";
const OUT = `${OUT_DIR}/pousada-cataratas-foz-do-iguacu-og.jpg`;

await mkdir(OUT_DIR, { recursive: true });
await sharp(SRC)
  .resize(1200, 630, { fit: "cover", position: "centre" })
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile(OUT);

console.log(`OK → ${OUT}`);
