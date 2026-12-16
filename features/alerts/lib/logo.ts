import { readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const LOGO_FILE = join(process.cwd(), "public/logo.svg");
const SVG_DENSITY = 300;

export const readLogoSvg = () => {
  try {
    return readFileSync(LOGO_FILE, "utf8");
  } catch (error) {
    console.error("[alerts export logo]", error);
    return null;
  }
};

export const logoPng = async (height: number) => {
  const svg = readLogoSvg();
  if (!svg) return null;
  return sharp(Buffer.from(svg), { density: SVG_DENSITY })
    .resize({ height })
    .png()
    .toBuffer();
};
