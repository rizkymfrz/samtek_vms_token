import {
  format,
  setHours,
  setMilliseconds,
  setMinutes,
  setSeconds,
} from "date-fns";
import { EXPORT_MAX_MS } from "../schemas/export";

const DEFAULT_LENGTH_MS = 5 * 60 * 1000;

export const withTime = (day: Date, time: string) => {
  const [hour = 0, minute = 0, second = 0] = time.split(":").map(Number);
  return setMilliseconds(
    setSeconds(setMinutes(setHours(day, hour), minute), second),
    0,
  );
};

export const timeOf = (date: Date) => format(date, "HH:mm:ss");

export const defaultWindow = (
  ranges: { from: number; to: number }[],
  day: Date,
  now = Date.now(),
) => {
  const first = ranges[0];
  const start = first ? first.from : day.getTime();
  const last = ranges.at(-1)?.to ?? now;
  const end = Math.min(start + DEFAULT_LENGTH_MS, Math.max(last, start + 1000));
  return { start: new Date(start), end: new Date(end) };
};

export const rangeProblem = (since: Date, until: Date, now = Date.now()) => {
  if (until.getTime() <= since.getTime())
    return "End time must be after start time.";
  if (until.getTime() - since.getTime() > EXPORT_MAX_MS) {
    return "The range must be 31 days or less.";
  }
  if (since.getTime() > now) return "Start time must not be in the future.";
  return null;
};

export const formatBytes = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : bytes < 1024 ** 3
      ? `${(bytes / 1024 ** 2).toFixed(1)} MB`
      : `${(bytes / 1024 ** 3).toFixed(2)} GB`;
