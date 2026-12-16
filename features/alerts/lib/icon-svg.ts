import * as box from "lucide-react/icons/box";
import * as cctv from "lucide-react/icons/cctv";
import * as chartColumn from "lucide-react/icons/chart-column";
import * as clock from "lucide-react/icons/clock";
import * as gauge from "lucide-react/icons/gauge";
import * as hash from "lucide-react/icons/hash";
import * as image from "lucide-react/icons/image";
import * as messageSquareText from "lucide-react/icons/message-square-text";
import * as shieldAlert from "lucide-react/icons/shield-exclamation-point";
import * as squareDashed from "lucide-react/icons/square-dashed";
import * as tag from "lucide-react/icons/tag";
import * as triangleAlert from "lucide-react/icons/triangle-exclamation-point";

type IconData = {
  size: number;
  node: [string, Record<string, string>][];
};

const dataOf = (module: object) => {
  const data = (module as { __iconData?: IconData }).__iconData;
  if (!data) throw new Error("The icon module has no __iconData.");
  return data;
};

export const ICONS = {
  box: dataOf(box),
  cctv: dataOf(cctv),
  chartColumn: dataOf(chartColumn),
  clock: dataOf(clock),
  gauge: dataOf(gauge),
  hash: dataOf(hash),
  image: dataOf(image),
  messageSquareText: dataOf(messageSquareText),
  shieldAlert: dataOf(shieldAlert),
  squareDashed: dataOf(squareDashed),
  tag: dataOf(tag),
  triangleAlert: dataOf(triangleAlert),
};

export type IconName = keyof typeof ICONS;

const attributes = (values: Record<string, string>) =>
  Object.entries(values)
    .filter(([name]) => name !== "key")
    .map(([name, value]) => `${name}="${value}"`)
    .join(" ");

export const iconSvg = (name: IconName, color: string) => {
  const { size, node } = ICONS[name];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${node
    .map(([tag, values]) => `<${tag} ${attributes(values)}/>`)
    .join("")}</svg>`;
};
