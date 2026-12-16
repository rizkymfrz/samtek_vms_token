import type { Column, Content } from "pdfmake/interfaces";
import { EXPORT_THEME } from "@/config/export-theme";
import {
  type AlertStats,
  bucketName,
  type Count,
  type ReportContext,
  summaryText,
  type Timeline,
} from "./alert-stats";
import type { IconName } from "./icon-svg";
import { readLogoSvg } from "./logo";
import { boxLayout, CONTENT_WIDTH, icon, type Margin } from "./pdf-kit";
import { SPACE } from "./spacing";

const LOGO_HEIGHT = 24;
const LOGO_RATIO = 627 / 659;
const KPI_ICON_SIZE = 16;
const SECTION_ICON_SIZE = 10;
const GAP = SPACE.md;
const CHART_INNER_WIDTH = CONTENT_WIDTH - 22;
const HALF_BOX_WIDTH = (CONTENT_WIDTH - GAP) / 2;
const TIMELINE_HEIGHT = 70;
const BAR_NAME_WIDTH = 108;
const BAR_MAX_WIDTH = 80;
const BAR_COUNT_WIDTH = 24;
const NAME_MAX_LENGTH = 24;
const MAX_BAR_WIDTH = 24;
const BAR_ROW_HEIGHT = 9.7;

const BAR_COLORS = [
  EXPORT_THEME.chart5,
  EXPORT_THEME.chart4,
  EXPORT_THEME.chart3,
  EXPORT_THEME.chart2,
  EXPORT_THEME.chart1,
];

const KPI_LABEL_COLOR = EXPORT_THEME.mutedForeground;

const kpi = (
  label: string,
  value: string | number,
  iconName: IconName,
): Column => ({
  width: "*",
  table: {
    widths: ["*"],
    body: [
      [
        {
          columns: [
            {
              width: "*",
              stack: [
                { text: label, fontSize: 8, color: KPI_LABEL_COLOR },
                { text: String(value), fontSize: 20, bold: true },
              ],
            },
            icon(iconName, KPI_LABEL_COLOR, KPI_ICON_SIZE),
          ],
        },
      ],
    ],
  },
  layout: boxLayout({}),
});

const truncate = (value: string) =>
  value.length > NAME_MAX_LENGTH
    ? `${value.slice(0, NAME_MAX_LENGTH - 1)}…`
    : value;

const legendItem = (label: string, color: string): Column => ({
  columns: [
    {
      canvas: [{ type: "rect", x: 0, y: 2, w: 6, h: 6, color }],
      width: 9,
    },
    { text: label, fontSize: 7, color: EXPORT_THEME.mutedForeground },
  ],
  width: "auto",
  columnGap: 0,
});

const sectionTitle = (
  title: string,
  iconName: IconName,
  right: Column[] = [],
): Content => ({
  columns: [
    { ...icon(iconName, EXPORT_THEME.mutedForeground, SECTION_ICON_SIZE) },
    { text: title, bold: true, fontSize: 9, width: "*" },
    ...right,
  ],
  columnGap: SPACE.sm,
  margin: [0, 0, 0, SPACE.md],
});

const chartBox = (content: Content[], width: number | "*"): Column => ({
  width,
  table: { widths: ["*"], body: [[{ stack: content }]] },
  layout: boxLayout({}),
});

const timelineCanvas = (timeline: Timeline): Content => {
  const count = timeline.buckets.length;
  const gap = count > 1 ? 1 : 0;
  const barWidth = Math.min(
    MAX_BAR_WIDTH,
    Math.max(1, (CHART_INNER_WIDTH - gap * (count - 1)) / count),
  );
  const unit = timeline.max > 0 ? TIMELINE_HEIGHT / timeline.max : 0;
  const grid = [0, 0.5, 1].map((ratio) => ({
    type: "line" as const,
    x1: 0,
    y1: ratio * TIMELINE_HEIGHT,
    x2: CHART_INNER_WIDTH,
    y2: ratio * TIMELINE_HEIGHT,
    lineWidth: 0.5,
    lineColor: EXPORT_THEME.border,
  }));
  const bars = timeline.buckets.flatMap((bucket, index) => {
    const x = index * (barWidth + gap);
    const other = bucket.other * unit;
    const high = bucket.high * unit;
    return [
      ...(other > 0
        ? [
            {
              type: "rect" as const,
              x,
              y: TIMELINE_HEIGHT - other,
              w: barWidth,
              h: other,
              color: EXPORT_THEME.primary,
            },
          ]
        : []),
      ...(high > 0
        ? [
            {
              type: "rect" as const,
              x,
              y: TIMELINE_HEIGHT - other - high,
              w: barWidth,
              h: high,
              color: EXPORT_THEME.destructive,
            },
          ]
        : []),
    ];
  });
  return { canvas: [...grid, ...bars] };
};

const axisLabels = (labels: string[]): Content => ({
  columns: labels.map((text, index) => ({
    text,
    fontSize: 7,
    color: EXPORT_THEME.mutedForeground,
    alignment:
      labels.length === 1
        ? "left"
        : index === 0
          ? "left"
          : index === labels.length - 1
            ? "right"
            : "center",
  })),
  margin: [0, SPACE.sm, 0, 0],
});

const timelineBox = (timeline: Timeline): Content => ({
  columns: [
    chartBox(
      [
        sectionTitle("Alarms over time", "chartColumn", [
          legendItem("High", EXPORT_THEME.destructive),
          legendItem("Other", EXPORT_THEME.primary),
          {
            text: `${bucketName(timeline.size)} · peak ${timeline.max}`,
            fontSize: 7,
            color: EXPORT_THEME.mutedForeground,
            width: "auto",
            margin: [SPACE.md, 0, 0, 0] as Margin,
          },
        ]),
        timelineCanvas(timeline),
        axisLabels(timeline.labels),
      ],
      "*",
    ),
  ],
  margin: [0, 0, 0, GAP],
});

const barRow = (item: Count, index: number, max: number): Content => ({
  columns: [
    { text: truncate(item.name), width: BAR_NAME_WIDTH, fontSize: 8 },
    {
      canvas: [
        {
          type: "rect",
          x: 0,
          y: 1.5,
          w: Math.max(2, (item.count / max) * BAR_MAX_WIDTH),
          h: 7,
          r: 1,
          color: BAR_COLORS[index] ?? EXPORT_THEME.chart1,
        },
      ],
      width: BAR_MAX_WIDTH,
    },
    {
      text: String(item.count),
      width: BAR_COUNT_WIDTH,
      fontSize: 8,
      alignment: "right",
    },
  ],
  columnGap: SPACE.md,
  margin: [0, 0, 0, SPACE.sm],
});

const spacerRow: Content = {
  canvas: [
    {
      type: "rect",
      x: 0,
      y: 0,
      w: 1,
      h: BAR_ROW_HEIGHT,
      color: EXPORT_THEME.background,
    },
  ],
  margin: [0, 0, 0, SPACE.sm],
};

const barList = (items: Count[], rows: number): Content => {
  const max = Math.max(...items.map((item) => item.count), 1);
  return {
    stack: [
      ...items.map((item, index) => barRow(item, index, max)),
      ...Array.from({ length: rows - items.length }, () => spacerRow),
    ],
  };
};

const rankingBoxes = (stats: AlertStats): Content => {
  const rows = Math.max(stats.topTypes.length, stats.topCameras.length);
  return {
    columns: [
      chartBox(
        [sectionTitle("Top alarm types", "tag"), barList(stats.topTypes, rows)],
        HALF_BOX_WIDTH,
      ),
      chartBox(
        [sectionTitle("Top cameras", "cctv"), barList(stats.topCameras, rows)],
        HALF_BOX_WIDTH,
      ),
    ],
    columnGap: GAP,
    margin: [0, 0, 0, GAP],
  };
};

const introBox = (report: ReportContext): Content => {
  const note = report.note.trim();
  return {
    table: {
      widths: ["*"],
      body: [
        [
          {
            columnGap: SPACE.md,
            columns: [
              {
                ...icon(
                  "messageSquareText",
                  EXPORT_THEME.primary,
                  KPI_ICON_SIZE,
                ),
              },
              {
                width: "*",
                stack: [
                  ...(note
                    ? [
                        {
                          text: note,
                          fontSize: 10,
                          margin: [0, 0, 0, SPACE.sm] as Margin,
                        },
                      ]
                    : []),
                  {
                    text: summaryText(report.stats, report.since, report.until),
                    fontSize: 8,
                    color: EXPORT_THEME.mutedForeground,
                  },
                ],
              },
            ],
          },
        ],
      ],
    },
    layout: boxLayout({ accent: EXPORT_THEME.primary }),
    margin: [0, 0, 0, GAP],
  };
};

export const summaryContent = (report: ReportContext): Content[] => {
  const { stats } = report;
  const logo = readLogoSvg();
  return [
    {
      columns: [
        ...(logo
          ? [
              {
                svg: logo,
                width: LOGO_HEIGHT * LOGO_RATIO,
                height: LOGO_HEIGHT,
              },
            ]
          : []),
        {
          text: "SAMTEK",
          fontSize: 16,
          bold: true,
          margin: [0, SPACE.xs, 0, 0],
        },
      ],
      columnGap: SPACE.md,
      margin: [0, 0, 0, SPACE.md],
    },
    {
      canvas: [
        {
          type: "rect",
          x: 0,
          y: 0,
          w: CONTENT_WIDTH,
          h: 2,
          color: EXPORT_THEME.primary,
        },
      ],
      margin: [0, 0, 0, SPACE.lg],
    },
    introBox(report),
    {
      columns: [
        kpi("Alarms", stats.total, "shieldAlert"),
        kpi("High risk", stats.high, "triangleAlert"),
        kpi("Medium risk", stats.medium, "triangleAlert"),
        kpi("Peak hour", stats.peak?.label ?? "—", "clock"),
      ],
      columnGap: GAP,
      margin: [0, 0, 0, GAP],
    },
    ...(stats.total > 0
      ? [timelineBox(stats.timeline), rankingBoxes(stats)]
      : []),
    { text: "", margin: [0, 0, 0, SPACE.sm] },
  ];
};
