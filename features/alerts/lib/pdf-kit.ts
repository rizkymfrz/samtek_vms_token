import type { TableLayout } from "pdfmake/interfaces";
import { EXPORT_THEME } from "@/config/export-theme";
import { type IconName, iconSvg } from "./icon-svg";
import { SPACE } from "./spacing";

export type Margin = [number, number, number, number];

export const CONTENT_WIDTH = 531;
const BORDER_WIDTH = 0.5;
export const BOX_INNER_WIDTH = CONTENT_WIDTH - 2 * SPACE.md - 2 * BORDER_WIDTH;
const ACCENT_WIDTH = 3;

export const boxLayout = (options: {
  fill?: string;
  accent?: string;
}): TableLayout => ({
  fillColor: () => options.fill ?? null,
  hLineColor: () => options.fill ?? EXPORT_THEME.border,
  vLineColor: (index) =>
    index === 0 && options.accent
      ? options.accent
      : (options.fill ?? EXPORT_THEME.border),
  hLineWidth: () => BORDER_WIDTH,
  vLineWidth: (index) =>
    index === 0 && options.accent ? ACCENT_WIDTH : BORDER_WIDTH,
  paddingLeft: () => SPACE.md,
  paddingRight: () => SPACE.md,
  paddingTop: () => SPACE.md,
  paddingBottom: () => SPACE.sm,
});

const icons = new Map<string, string>();

type IconColumn = { svg: string; width: number; height: number };

export const icon = (
  name: IconName,
  color: string,
  size: number,
): IconColumn => {
  const key = `${name}:${color}`;
  const svg = icons.get(key) ?? iconSvg(name, color);
  icons.set(key, svg);
  return { svg, width: size, height: size };
};
