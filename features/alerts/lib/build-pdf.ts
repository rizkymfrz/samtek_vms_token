import { join } from "node:path";
import pdfmake from "pdfmake";
import type { Column, Content, TDocumentDefinitions } from "pdfmake/interfaces";
import { EXPORT_THEME } from "@/config/export-theme";
import { formatDateTime } from "@/lib/format-date";
import type { ReportContext } from "./alert-stats";
import type { IconName } from "./icon-svg";
import { type ImageSlot, imageSlots } from "./image-slots";
import type { Snapshot } from "./load-snapshots";
import { boxLayout, CONTENT_WIDTH, icon, type Margin } from "./pdf-kit";
import { summaryContent } from "./pdf-summary";
import { SPACE } from "./spacing";
import type { AlertRow } from "../types";

const FONT_DIR = join(process.cwd(), "node_modules/@fontsource/inter/files");
const REGULAR_FONT = join(FONT_DIR, "inter-latin-400-normal.woff");
const BOLD_FONT = join(FONT_DIR, "inter-latin-600-normal.woff");

pdfmake.addFonts({
  Inter: {
    normal: REGULAR_FONT,
    bold: BOLD_FONT,
    italics: REGULAR_FONT,
    bolditalics: BOLD_FONT,
  },
});

pdfmake.setUrlAccessPolicy(() => false);

pdfmake.setLocalAccessPolicy(
  (path) => path === REGULAR_FONT || path === BOLD_FONT,
);

const RISK_STYLE = {
  high: {
    background: EXPORT_THEME.badgeDestructive,
    color: EXPORT_THEME.badgeDestructiveText,
  },
  medium: {
    background: EXPORT_THEME.badgeSecondary,
    color: EXPORT_THEME.secondaryForeground,
  },
  low: {
    background: EXPORT_THEME.muted,
    color: EXPORT_THEME.mutedForeground,
  },
} as const;

const SCENE_FIT: [number, number] = [120, 68];
const PLATE_FIT: [number, number] = [120, 36];
const FIELD_COLUMNS = 3;
const FIELD_ICON_SIZE = 8;
const TITLE_ICON_SIZE = 12;
const BADGE_WIDTH = 56;
const RULE_WIDTH = 380;

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

const field = (label: string, value: string, iconName?: IconName): Content => ({
  stack: [
    {
      columns: [
        ...(iconName
          ? [
              {
                ...icon(
                  iconName,
                  EXPORT_THEME.mutedForeground,
                  FIELD_ICON_SIZE,
                ),
                margin: [0, 0.5, 0, 0] as Margin,
              },
            ]
          : []),
        { text: label, fontSize: 7, color: EXPORT_THEME.mutedForeground },
      ],
      columnGap: SPACE.sm,
    },
    { text: value || "—", fontSize: 9 },
  ],
  margin: [0, 0, 0, SPACE.sm],
});

const fieldRows = (fields: Content[]): Content[] => {
  const rows: Content[] = [];
  for (let start = 0; start < fields.length; start += FIELD_COLUMNS) {
    const cells = fields.slice(start, start + FIELD_COLUMNS);
    while (cells.length < FIELD_COLUMNS) cells.push({ text: "" });
    rows.push({ columns: cells, columnGap: SPACE.md });
  }
  return rows;
};

const PLACEHOLDER_LINE_HEIGHT = 10;

const placeholder = (label: string, height: number): Content => ({
  table: {
    widths: [SCENE_FIT[0]],
    heights: [height],
    body: [
      [
        {
          margin: [0, (height - PLACEHOLDER_LINE_HEIGHT) / 2, 0, 0],
          columnGap: SPACE.sm,
          columns: [
            { text: "", width: "*" },
            icon("image", EXPORT_THEME.mutedForeground, FIELD_ICON_SIZE),
            {
              text: label,
              fontSize: 8,
              color: EXPORT_THEME.mutedForeground,
              width: "auto",
            },
            { text: "", width: "*" },
          ],
        },
      ],
    ],
  },
  layout: {
    fillColor: () => EXPORT_THEME.muted,
    hLineWidth: () => 0,
    vLineWidth: () => 0,
    paddingLeft: () => 0,
    paddingRight: () => 0,
    paddingTop: () => 0,
    paddingBottom: () => 0,
  },
});

const slotContent = (
  slot: ImageSlot,
  snapshot: Snapshot | undefined,
): Content => {
  if (slot === "scene") return { image: snapshot?.scene ?? "", fit: SCENE_FIT };
  if (slot === "plate") return { image: snapshot?.plate ?? "", fit: PLATE_FIT };
  return slot === "no-snapshot"
    ? placeholder("No snapshot", SCENE_FIT[1])
    : placeholder("No plate", PLATE_FIT[1]);
};

const imageColumn = (
  row: AlertRow,
  snapshot: Snapshot | undefined,
): Column => ({
  width: SCENE_FIT[0],
  stack: imageSlots(row, snapshot).map((slot, index) => ({
    stack: [slotContent(slot, snapshot)],
    margin: [0, index === 0 ? 0 : SPACE.sm, 0, 0] as Margin,
  })),
});

const accentOf = (row: AlertRow) =>
  row.risk === "high" ? EXPORT_THEME.destructive : EXPORT_THEME.primary;

const infoColumn = (row: AlertRow): Column => {
  const common = [
    field("Time", formatDateTime(row.at), "clock"),
    field("Camera", row.camera, "cctv"),
    field("Object", row.object, "box"),
    field("Confidence", `${Math.round(row.score * 100)}%`, "gauge"),
    field("Perimeter", row.perimeter, "squareDashed"),
    field("Track ID", row.trackId === 0 ? "None" : String(row.trackId), "hash"),
  ];
  const details = row.details.map((detail) =>
    field(detail.label, detail.value),
  );
  return {
    width: "*",
    stack: [
      {
        columnGap: SPACE.md,
        columns: [
          icon("shieldAlert", accentOf(row), TITLE_ICON_SIZE),
          { text: row.title, bold: true, fontSize: 11, width: "*" },
          {
            text: ` ${capitalize(row.risk)} `,
            bold: true,
            width: BADGE_WIDTH,
            alignment: "right",
            ...RISK_STYLE[row.risk],
          },
        ],
        margin: [0, 0, 0, SPACE.md],
      },
      ...(row.description && row.description !== row.title
        ? [
            {
              text: row.description,
              margin: [0, 0, 0, SPACE.sm] as Margin,
            },
          ]
        : []),
      ...fieldRows(common),
      ...(details.length > 0
        ? [
            {
              canvas: [
                {
                  type: "line" as const,
                  x1: 0,
                  y1: 0,
                  x2: RULE_WIDTH,
                  y2: 0,
                  lineWidth: 0.5,
                  lineColor: EXPORT_THEME.border,
                },
              ],
              margin: [0, 0, 0, SPACE.sm] as Margin,
            },
            ...fieldRows(details),
          ]
        : []),
    ],
  };
};

const card = (
  row: AlertRow,
  snapshots: ReadonlyMap<string, Snapshot>,
): Content => ({
  table: {
    widths: ["*"],
    dontBreakRows: true,
    body: [
      [
        {
          columnGap: SPACE.lg,
          columns: [imageColumn(row, snapshots.get(row.id)), infoColumn(row)],
        },
      ],
    ],
  },
  layout: boxLayout({ accent: accentOf(row) }),
  margin: [0, 0, 0, SPACE.md],
});

export const buildAlertsPdf = (
  rows: AlertRow[],
  generatedAt: number,
  snapshots: ReadonlyMap<string, Snapshot>,
  report: ReportContext,
) => {
  const definition: TDocumentDefinitions = {
    pageSize: "A4",
    pageMargins: [32, 32, 32, 40],
    info: { title: "SAMTEK alarm report", creator: "SAMTEK" },
    defaultStyle: {
      font: "Inter",
      fontSize: 9,
      color: EXPORT_THEME.foreground,
    },
    footer: (page, pages) => ({
      margin: [SPACE.xl, SPACE.md, SPACE.xl, 0],
      stack: [
        {
          canvas: [
            {
              type: "line",
              x1: 0,
              y1: 0,
              x2: CONTENT_WIDTH,
              y2: 0,
              lineWidth: 0.5,
              lineColor: EXPORT_THEME.border,
            },
          ],
          margin: [0, 0, 0, SPACE.sm],
        },
        {
          columns: [
            {
              text: [
                { text: "SAMTEK", bold: true, color: EXPORT_THEME.foreground },
                { text: ` · Generated ${formatDateTime(generatedAt)}` },
              ],
            },
            {
              text: `${report.part ? `Part ${report.part.index} of ${report.part.total} · ` : ""}Page ${page} of ${pages}`,
              alignment: "right",
            },
          ],
          color: EXPORT_THEME.mutedForeground,
          fontSize: 8,
        },
      ],
    }),
    content: [
      ...summaryContent(report, generatedAt),
      ...rows.map((row) => card(row, snapshots)),
    ],
  };
  return pdfmake.createPdf(definition).getBuffer();
};
