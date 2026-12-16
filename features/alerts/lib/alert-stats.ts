import {
  formatDateTime,
  formatDayMonth,
  formatShortDateTime,
} from "@/lib/format-date";
import type { AlertRow } from "../types";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const JAKARTA_OFFSET_MS = 7 * HOUR_MS;
const MAX_BUCKETS = 48;
const TOP_LIMIT = 5;

const BUCKET_SIZES = [
  HOUR_MS,
  2 * HOUR_MS,
  3 * HOUR_MS,
  6 * HOUR_MS,
  12 * HOUR_MS,
  DAY_MS,
  2 * DAY_MS,
  7 * DAY_MS,
  14 * DAY_MS,
  30 * DAY_MS,
  90 * DAY_MS,
];

export type Count = { name: string; count: number };
type Bucket = { high: number; other: number };

export type Timeline = {
  size: number;
  buckets: Bucket[];
  max: number;
  labels: string[];
};

export type AlertStats = {
  total: number;
  high: number;
  medium: number;
  cameras: number;
  types: number;
  peak: { label: string; count: number } | null;
  topTypes: Count[];
  topCameras: Count[];
  timeline: Timeline;
};

export type ReportContext = {
  stats: AlertStats;
  since: number;
  until: number | null;
  note: string;
  part?: { index: number; total: number };
};

const plural = (count: number, noun: string) =>
  `${count} ${count === 1 ? noun : `${noun}s`}`;

const pad = (value: number) => String(value).padStart(2, "0");

export const topCounts = (
  rows: AlertRow[],
  key: (row: AlertRow) => string,
  limit = TOP_LIMIT,
): Count[] => {
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(key(row), (counts.get(key(row)) ?? 0) + 1);
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
};

export const buildTimeline = (rows: AlertRow[]): Timeline => {
  if (rows.length === 0)
    return { size: HOUR_MS, buckets: [], max: 0, labels: [] };
  const times = rows.map((row) => row.at);
  const first = Math.min(...times);
  const last = Math.max(...times);
  const size =
    BUCKET_SIZES.find(
      (candidate) => (last - first) / candidate < MAX_BUCKETS,
    ) ?? BUCKET_SIZES[BUCKET_SIZES.length - 1];
  const origin =
    Math.floor((first + JAKARTA_OFFSET_MS) / size) * size - JAKARTA_OFFSET_MS;
  const count = Math.floor((last - origin) / size) + 1;
  const buckets: Bucket[] = Array.from({ length: count }, () => ({
    high: 0,
    other: 0,
  }));
  for (const row of rows) {
    const bucket = buckets[Math.floor((row.at - origin) / size)];
    if (row.risk === "high") bucket.high += 1;
    else bucket.other += 1;
  }
  const label = (index: number) => {
    const start = origin + index * size;
    return size < DAY_MS ? formatShortDateTime(start) : formatDayMonth(start);
  };
  const indexes = [...new Set([0, Math.floor((count - 1) / 2), count - 1])];
  return {
    size,
    buckets,
    max: Math.max(...buckets.map((bucket) => bucket.high + bucket.other)),
    labels: indexes.map(label),
  };
};

const peakHour = (rows: AlertRow[]) => {
  const hours = new Map<number, number>();
  for (const row of rows) {
    const hour = Math.floor(((row.at + JAKARTA_OFFSET_MS) % DAY_MS) / HOUR_MS);
    hours.set(hour, (hours.get(hour) ?? 0) + 1);
  }
  const [best] = [...hours].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  return best ? { label: `${pad(best[0])}:00`, count: best[1] } : null;
};

export const statsOf = (rows: AlertRow[]): AlertStats => ({
  total: rows.length,
  high: rows.filter((row) => row.risk === "high").length,
  medium: rows.filter((row) => row.risk === "medium").length,
  cameras: new Set(rows.map((row) => row.camera)).size,
  types: new Set(rows.map((row) => row.title)).size,
  peak: peakHour(rows),
  topTypes: topCounts(rows, (row) => row.title),
  topCameras: topCounts(rows, (row) => row.camera),
  timeline: buildTimeline(rows),
});

export const bucketName = (size: number) => {
  const isHourly = size < DAY_MS;
  const count = size / (isHourly ? HOUR_MS : DAY_MS);
  const noun = isHourly ? "hour" : "day";
  return count === 1 ? `per ${noun}` : `per ${count} ${noun}s`;
};

export const summaryText = (
  stats: AlertStats,
  since: number,
  until: number | null,
) => {
  const period = `${formatDateTime(since)} – ${until === null ? "now" : formatDateTime(until)}`;
  const [type] = stats.topTypes;
  const [camera] = stats.topCameras;
  return [
    `This report covers ${period}: ${plural(stats.total, "alarm")} from ${plural(stats.cameras, "camera")} across ${plural(stats.types, "alarm type")}.`,
    ...(stats.high > 0
      ? [
          `${plural(stats.high, "alarm")} ${stats.high === 1 ? "is" : "are"} high risk.`,
        ]
      : []),
    ...(type && camera
      ? [
          `${type.name} is the most frequent type (${type.count}), and ${camera.name} has the most alarms (${camera.count}).`,
        ]
      : []),
  ].join(" ");
};
