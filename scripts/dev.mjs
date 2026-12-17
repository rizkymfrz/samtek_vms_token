import { spawn, spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();

const run = (command, args) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${command} exited ${code}`)),
    );
  });

const waitFor = async (url) => {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      await fetch(url, { redirect: "manual" });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error(`${url} did not come up`);
};

const showcase = () => {
  const uiIds = readdirSync("components/ui")
    .filter((file) => file.endsWith(".tsx"))
    .map((file) => file.replace(/\.tsx$/, ""));
  const registry = readFileSync("app/showcase/_registry.tsx", "utf8");
  const registered = [...registry.matchAll(/\{ id: "([^"]+)"/g)].map(
    (match) => match[1],
  );
  const missing = uiIds.filter((id) => !registered.includes(id));
  const stale = registered.filter((id) => !uiIds.includes(id));
  if (missing.length || stale.length) {
    if (missing.length)
      console.error(`Not in showcase registry: ${missing.join(", ")}`);
    if (stale.length)
      console.error(
        `Registered but missing in components/ui: ${stale.join(", ")}`,
      );
    process.exit(1);
  }
  console.log(
    `Showcase covers all ${uiIds.length} components in components/ui.`,
  );
};

const worker = () => {
  mkdirSync("public", { recursive: true });
  copyFileSync(
    "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs",
    "public/maplibre-gl-worker.mjs",
  );
};

const stopTree = (child) => {
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
  } else {
    child.kill();
  }
};

const desktop = async () => {
  worker();
  const next = spawn(
    process.execPath,
    [resolve("node_modules/next/dist/bin/next"), "dev"],
    { cwd: root, stdio: "inherit" },
  );
  try {
    await waitFor("http://localhost:3000");
    await run("npx", ["electron", "electron/main.cjs"]);
  } finally {
    stopTree(next);
  }
};

const icon = async () => {
  const { default: sharp } = await import("sharp");
  const size = 512;
  const logo = await sharp("app/icon.svg", { density: 300 })
    .resize(size, size, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
  await sharp(logo).toFile("electron/icon.png");
};

const EXPORT_THEME_FILE = "config/export-theme.ts";

const EXPORT_TOKENS = {
  background: "var(--background)",
  foreground: "var(--foreground)",
  mutedForeground: "var(--muted-foreground)",
  muted: "var(--muted)",
  border: "var(--border)",
  primary: "var(--primary)",
  primaryForeground: "var(--primary-foreground)",
  secondaryForeground: "var(--secondary-foreground)",
  destructive: "var(--destructive)",
  badgePrimary: "var(--badge-primary)",
  badgePrimaryText:
    "color-mix(in oklch, var(--primary), var(--foreground) 35%)",
  badgeSecondary: "var(--badge-secondary)",
  badgeDestructive: "var(--badge-destructive)",
  badgeDestructiveText:
    "color-mix(in oklch, var(--destructive), var(--foreground) 25%)",
  chart1: "var(--chart-1)",
  chart2: "var(--chart-2)",
  chart3: "var(--chart-3)",
  chart4: "var(--chart-4)",
  chart5: "var(--chart-5)",
  stripe: "color-mix(in oklch, var(--muted) 20%, var(--background))",
};

const cssVariables = (css) => {
  const variables = {};
  for (const block of css.matchAll(
    /(?:^|\n):root(?:,\s*\.dark)?\s*\{([^}]*)\}/g,
  )) {
    for (const item of block[1].matchAll(/--([\w-]+):\s*([^;]+);/g)) {
      variables[item[1]] = item[2].trim().replace(/\s+/g, " ");
    }
  }
  return variables;
};

const MIX =
  /^color-mix\(in oklch,\s*(var\(--[\w-]+\))(?:\s+([\d.]+)%)?\s*,\s*(var\(--[\w-]+\))(?:\s+([\d.]+)%)?\s*\)$/;

const OKLCH = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/;
const VAR = /^var\(--([\w-]+)\)$/;
const ACHROMATIC = 1e-4;

const resolveColor = (value, variables) => {
  const reference = VAR.exec(value);
  if (reference) return resolveColor(variables[reference[1]], variables);
  const plain = OKLCH.exec(value);
  if (plain) return [Number(plain[1]), Number(plain[2]), Number(plain[3])];
  const mix = MIX.exec(value);
  if (!mix) throw new Error(`Unsupported color: ${value}`);
  const first = resolveColor(mix[1], variables);
  const second = resolveColor(mix[3], variables);
  const one = mix[2] === undefined ? undefined : Number(mix[2]) / 100;
  const two = mix[4] === undefined ? undefined : Number(mix[4]) / 100;
  const weightTwo =
    two !== undefined && one !== undefined
      ? two / (one + two)
      : two !== undefined
        ? two
        : one !== undefined
          ? 1 - one
          : 0.5;
  const weightOne = 1 - weightTwo;
  const hueOne = first[1] < ACHROMATIC ? second[2] : first[2];
  const hueTwo = second[1] < ACHROMATIC ? first[2] : second[2];
  let delta = hueTwo - hueOne;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  return [
    first[0] * weightOne + second[0] * weightTwo,
    first[1] * weightOne + second[1] * weightTwo,
    hueOne + delta * weightTwo,
  ];
};

const toHex = ([lightness, chroma, hue]) => {
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const channel = (value) => {
    const clamped = Math.min(1, Math.max(0, value));
    const encoded =
      clamped <= 0.0031308
        ? 12.92 * clamped
        : 1.055 * clamped ** (1 / 2.4) - 0.055;
    return Math.round(encoded * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${linear.map(channel).join("")}`;
};

const exportTheme = async () => {
  const variables = cssVariables(readFileSync("app/globals.css", "utf8"));
  const entries = Object.entries(EXPORT_TOKENS).map(
    ([name, value]) =>
      `  ${name}: ${JSON.stringify(toHex(resolveColor(value, variables)))},`,
  );
  const { format, resolveConfig } = await import("prettier");
  const file = resolve(EXPORT_THEME_FILE);
  const text = await format(
    `export const EXPORT_THEME = {\n${entries.join("\n")}\n} as const;\n`,
    { ...(await resolveConfig(file)), filepath: file },
  );
  if (process.argv.includes("--check")) {
    const current = existsSync(file) ? readFileSync(file, "utf8") : "";
    if (current !== text) {
      console.error(
        `${EXPORT_THEME_FILE} is out of date. Run: npm run export-theme`,
      );
      process.exit(1);
    }
    console.log(`${EXPORT_THEME_FILE} matches app/globals.css.`);
    return;
  }
  writeFileSync(file, text);
  console.log(`Wrote ${EXPORT_THEME_FILE}.`);
};

const commands = {
  showcase,
  worker,
  desktop,
  icon,
  "export-theme": exportTheme,
};

const command = commands[process.argv[2]];

if (command) await command();
else {
  console.error(
    "Usage: node scripts/dev.mjs showcase | worker | desktop | icon | export-theme [--check]",
  );
  process.exit(1);
}
