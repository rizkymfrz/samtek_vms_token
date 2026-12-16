import type { AlertRow } from "../types";

const JAKARTA_OFFSET_MS = 7 * 3_600_000;

type ExportColumn = {
  header: string;
  width: number;
  format?: string;
  image?: "scene" | "plate";
  isWrapped?: boolean;
  value: (row: AlertRow) => string | number | Date;
};

const PLATE_LABEL = "Plate number";

export const hasPlateNumber = (row: AlertRow) =>
  row.details.some((detail) => detail.label === PLATE_LABEL);

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

const plateNumberOf = (row: AlertRow) =>
  row.details.find((detail) => detail.label === PLATE_LABEL)?.value ?? "";

const detailsText = (row: AlertRow, separator: string) =>
  row.details
    .filter((detail) => detail.label !== PLATE_LABEL)
    .map((detail) => `${detail.label}: ${detail.value}`)
    .join(separator);

const ALERT_COLUMNS: ExportColumn[] = [
  {
    header: "Time",
    width: 22,
    format: "dd mmm yyyy hh:mm:ss",
    value: (row) => new Date(row.at + JAKARTA_OFFSET_MS),
  },
  { header: "Camera", width: 24, value: (row) => row.camera },
  { header: "Alarm type", width: 26, value: (row) => row.title },
  { header: "Risk level", width: 12, value: (row) => capitalize(row.risk) },
  { header: "Object", width: 16, value: (row) => row.object },
  {
    header: "Confidence",
    width: 12,
    format: "0%",
    value: (row) => row.score,
  },
  { header: "Perimeter", width: 24, value: (row) => row.perimeter },
  { header: PLATE_LABEL, width: 16, value: plateNumberOf },
  {
    header: "Track ID",
    width: 10,
    value: (row) => (row.trackId === 0 ? "None" : row.trackId),
  },
  {
    header: "Description",
    width: 32,
    isWrapped: true,
    value: (row) =>
      row.description.trim() === row.title.trim() ? "" : row.description,
  },
  {
    header: "Details",
    width: 40,
    isWrapped: true,
    value: (row) => detailsText(row, "; "),
  },
];

const IMAGE_COLUMNS: ExportColumn[] = [
  { header: "Snapshot", width: 19, image: "scene", value: () => "" },
  { header: "Plate image", width: 14, image: "plate", value: () => "" },
];

const NO_IMAGES = { scene: false, plate: false };

export const alertColumns = (
  rows: AlertRow[],
  images: { scene: boolean; plate: boolean } = NO_IMAGES,
) => [
  ...IMAGE_COLUMNS.filter((column) => column.image && images[column.image]),
  ...ALERT_COLUMNS.filter(
    (column) =>
      column.header !== PLATE_LABEL ||
      rows.some((row) => plateNumberOf(row) !== ""),
  ),
];
