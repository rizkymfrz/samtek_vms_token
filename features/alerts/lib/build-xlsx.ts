import { PassThrough, Readable } from "node:stream";
import ExcelJS from "exceljs";
import sharp from "sharp";
import { EXPORT_THEME } from "@/config/export-theme";
import { formatDateTime } from "@/lib/format-date";
import { type ReportContext, summaryText } from "./alert-stats";
import { alertColumns } from "./export-columns";
import type { Snapshot } from "./load-snapshots";
import { logoPng } from "./logo";
import { SPACE } from "./spacing";
import type { AlertRow } from "../types";

const argb = (hex: string) => `FF${hex.slice(1).toUpperCase()}`;

const solid = (hex: string) =>
  ({
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: argb(hex) },
  }) as const;

const LINE = {
  style: "thin",
  color: { argb: argb(EXPORT_THEME.border) },
} as const;

const GRID = { top: LINE, left: LINE, bottom: LINE, right: LINE };
const BODY_FONT = { color: { argb: argb(EXPORT_THEME.foreground) } };

const HEADING_FONT = {
  bold: true,
  color: { argb: argb(EXPORT_THEME.primaryForeground) },
};

const TAB = { tabColor: { argb: argb(EXPORT_THEME.primary) } };

const RISK_STYLE: Record<string, { fill: string; font: string }> = {
  High: {
    fill: EXPORT_THEME.badgeDestructive,
    font: EXPORT_THEME.badgeDestructiveText,
  },
  Medium: {
    fill: EXPORT_THEME.badgeSecondary,
    font: EXPORT_THEME.secondaryForeground,
  },
  Low: { fill: EXPORT_THEME.muted, font: EXPORT_THEME.mutedForeground },
};

const RISK_HEADER = "Risk level";
const TITLE_ROW_HEIGHT = SPACE.xl;
const TEXT_LINE_HEIGHT = SPACE.lg;
const TEXT_PADDING = SPACE.md;
const SPACER_ROW_HEIGHT = SPACE.md;
const HEADER_ROW = 4;
const A4_PAPER = 9;

const printFooter = (generatedAt: number) =>
  `&LSAMTEK · Generated ${formatDateTime(generatedAt)}&RPage &P of &N`;

const DOCUMENT_TITLE = "SAMTEK alarm report";
const DOCUMENT_AUTHOR = "SAMTEK";

const documentProperties = (generatedAt: number) => ({
  creator: DOCUMENT_AUTHOR,
  lastModifiedBy: DOCUMENT_AUTHOR,
  created: new Date(generatedAt),
  modified: new Date(generatedAt),
});

const PRINT_MARGINS = {
  left: 0.4,
  right: 0.4,
  top: 0.5,
  bottom: 0.6,
  header: 0.3,
  footer: 0.3,
};

const IMAGE_ROW_HEIGHT = SPACE.xxl;
const IMAGE_OFFSET = 0.05;
const SCENE_BOX = { width: 128, height: 72 };
const PLATE_BOX = { width: 96, height: 30 };
const LOGO_PIXEL_HEIGHT = 56;
const LOGO_DISPLAY_HEIGHT = 26;
const LOGO_RATIO = 627 / 659;
const LOGO_INDENT = 2;
const MUTED_FONT = { color: { argb: argb(EXPORT_THEME.mutedForeground) } };

type Rich = {
  workbook: ExcelJS.Workbook;
  snapshots: ReadonlyMap<string, Snapshot>;
};

type ImageBuffer = Parameters<ExcelJS.Workbook["addImage"]>[0]["buffer"];

const asImage = (buffer: Buffer) => buffer as unknown as ImageBuffer;

const commit = (row: ExcelJS.Row) => {
  (row as { commit?: () => void }).commit?.();
};

const dataUriBuffer = (uri: string) =>
  Buffer.from(uri.slice(uri.indexOf(",") + 1), "base64");

const placeImage = async (
  rich: Rich,
  sheet: ExcelJS.Worksheet,
  uri: string,
  position: { column: number; row: number },
  box: { width: number; height: number },
) => {
  const buffer = dataUriBuffer(uri);
  const { width = box.width, height = box.height } =
    await sharp(buffer).metadata();
  const scale = Math.min(box.width / width, box.height / height);
  const id = rich.workbook.addImage({
    buffer: asImage(buffer),
    extension: "jpeg",
  });
  sheet.addImage(id, {
    tl: {
      col: position.column - 1 + IMAGE_OFFSET,
      row: position.row - 1 + IMAGE_OFFSET,
    },
    ext: {
      width: Math.round(width * scale),
      height: Math.round(height * scale),
    },
  });
};

const clearBorders = (row: ExcelJS.Row, columnCount: number) => {
  for (let index = 1; index <= columnCount; index += 1) {
    row.getCell(index).border = {};
  }
};

const writeTextRow = (
  sheet: ExcelJS.Worksheet,
  columnCount: number,
  text: string,
  font: Partial<ExcelJS.Font>,
  charsPerLine: number,
) => {
  const row = sheet.addRow([text]);
  sheet.mergeCells(row.number, 1, row.number, columnCount);
  clearBorders(row, columnCount);
  const cell = row.getCell(1);
  cell.font = font;
  cell.numFmt = "General";
  cell.alignment = { wrapText: true, vertical: "middle", horizontal: "left" };
  row.height =
    Math.max(1, Math.ceil(text.length / charsPerLine)) * TEXT_LINE_HEIGHT +
    TEXT_PADDING;
  commit(row);
};

const writeHeaderBlock = async (
  sheet: ExcelJS.Worksheet,
  columns: { width: number }[],
  report: ReportContext,
  generatedAt: number,
  rich?: Rich,
) => {
  const columnCount = columns.length;
  const charsPerLine = columns.reduce((sum, column) => sum + column.width, 0);
  const logo = rich ? await logoPng(LOGO_PIXEL_HEIGHT) : null;
  const title = sheet.addRow(["SAMTEK"]);
  title.height = TITLE_ROW_HEIGHT;
  for (let index = 1; index <= columnCount; index += 1) {
    title.getCell(index).border = {
      bottom: { style: "medium", color: { argb: argb(EXPORT_THEME.primary) } },
    };
  }
  title.getCell(1).font = { bold: true, size: 16, color: BODY_FONT.color };
  title.getCell(1).alignment = {
    vertical: "middle",
    horizontal: "left",
    indent: logo ? LOGO_INDENT : 0,
  };
  if (rich && logo) {
    const id = rich.workbook.addImage({
      buffer: asImage(logo),
      extension: "png",
    });
    sheet.addImage(id, {
      tl: { col: IMAGE_OFFSET, row: 0.12 },
      ext: {
        width: Math.round(LOGO_DISPLAY_HEIGHT * LOGO_RATIO),
        height: LOGO_DISPLAY_HEIGHT,
      },
    });
  }
  commit(title);
  const note = report.note.trim();
  if (note) {
    writeTextRow(
      sheet,
      columnCount,
      note,
      { size: 11, ...BODY_FONT },
      charsPerLine,
    );
  }
  writeTextRow(
    sheet,
    columnCount,
    report.until === null
      ? summaryText(report.since, report.until, generatedAt)
      : `${summaryText(report.since, report.until, generatedAt)} Generated ${formatDateTime(generatedAt)}.`,
    { size: 9, ...MUTED_FONT },
    charsPerLine,
  );
  const spacer = sheet.addRow([]);
  spacer.height = SPACER_ROW_HEIGHT;
  clearBorders(spacer, columnCount);
  commit(spacer);
};

const fillSheet = async (
  sheet: ExcelJS.Worksheet,
  rows: AlertRow[],
  columns: ReturnType<typeof alertColumns>,
  headerRow: number,
  report: ReportContext,
  generatedAt: number,
  rich?: Rich,
  hasImages = false,
) => {
  sheet.autoFilter = {
    from: { row: headerRow, column: 1 },
    to: { row: headerRow + rows.length, column: columns.length },
  };
  sheet.columns = columns.map((column) => ({
    width: column.width,
    style: {
      font: BODY_FONT,
      border: GRID,
      alignment: {
        horizontal: "left",
        vertical: "middle",
        wrapText: column.isWrapped ?? false,
      },
      ...(column.format && { numFmt: column.format }),
    },
  }));
  await writeHeaderBlock(sheet, columns, report, generatedAt, rich);
  const header = sheet.addRow(columns.map((column) => column.header));
  header.eachCell((cell) => {
    cell.font = HEADING_FONT;
    cell.fill = solid(EXPORT_THEME.primary);
    cell.border = GRID;
    cell.numFmt = "General";
  });
  commit(header);
  const riskColumn =
    columns.findIndex((column) => column.header === RISK_HEADER) + 1;
  for (const alarm of rows) {
    const row = sheet.addRow(columns.map((column) => column.value(alarm)));
    if (hasImages) row.height = IMAGE_ROW_HEIGHT;
    const risk =
      RISK_STYLE[alarm.risk.charAt(0).toUpperCase() + alarm.risk.slice(1)];
    if (risk && riskColumn > 0) {
      const cell = row.getCell(riskColumn);
      cell.fill = solid(risk.fill);
      cell.font = { bold: true, color: { argb: argb(risk.font) } };
    }
    if (rich) {
      const snapshot = rich.snapshots.get(alarm.id);
      for (const [index, column] of columns.entries()) {
        const uri = column.image ? snapshot?.[column.image] : undefined;
        if (uri && column.image) {
          await placeImage(
            rich,
            sheet,
            uri,
            { column: index + 1, row: row.number },
            column.image === "plate" ? PLATE_BOX : SCENE_BOX,
          );
        }
      }
    }
    commit(row);
  }
};

export const buildAlertsWorkbook = async (
  rows: AlertRow[],
  report: ReportContext,
  generatedAt: number,
  snapshots?: ReadonlyMap<string, Snapshot>,
) => {
  const images = {
    scene: rows.some((row) => snapshots?.get(row.id)?.scene),
    plate: rows.some((row) => snapshots?.get(row.id)?.plate),
  };
  const columns = alertColumns(rows, images);
  const headerRow = HEADER_ROW + (report.note.trim() ? 1 : 0);
  const options = {
    views: [{ state: "frozen" as const, ySplit: headerRow }],
    properties: TAB,
    pageSetup: {
      paperSize: A4_PAPER,
      orientation: "landscape" as const,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: PRINT_MARGINS,
      printTitlesRow: `${headerRow}:${headerRow}`,
    },
    headerFooter: { oddFooter: printFooter(generatedAt) },
  };
  if (snapshots) {
    const workbook = new ExcelJS.Workbook();
    Object.assign(workbook, documentProperties(generatedAt), {
      title: DOCUMENT_TITLE,
    });
    const sheet = workbook.addWorksheet("Alarms", options);
    await fillSheet(
      sheet,
      rows,
      columns,
      headerRow,
      report,
      generatedAt,
      { workbook, snapshots },
      images.scene || images.plate,
    );
    return Readable.from([Buffer.from(await workbook.xlsx.writeBuffer())]);
  }
  const output = new PassThrough();
  const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream: output,
    useStyles: true,
    ...documentProperties(generatedAt),
  });
  Object.assign(workbook, { title: DOCUMENT_TITLE });
  const sheet = workbook.addWorksheet("Alarms", options);
  fillSheet(sheet, rows, columns, headerRow, report, generatedAt)
    .then(() => {
      sheet.commit();
      return workbook.commit();
    })
    .catch((error: unknown) => output.destroy(error as Error));
  return output;
};
