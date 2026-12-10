import type { NvrRecord } from "../types";

export const ALL = "all";

export type Filters = {
  query: string;
  status: string;
  server: string;
};

export const DEFAULT_FILTERS: Filters = {
  query: "",
  status: ALL,
  server: ALL,
};

export const isFiltered = (filters: Filters) =>
  filters.query.trim() !== "" ||
  filters.status !== ALL ||
  filters.server !== ALL;

export const filterNvrs = (nvrs: NvrRecord[], filters: Filters) => {
  const needle = filters.query.trim().toLowerCase();
  return nvrs.filter(
    (nvr) =>
      (filters.status === ALL ||
        nvr.isEnabled === (filters.status === "enabled")) &&
      (filters.server === ALL || nvr.edgeServerId === filters.server) &&
      (!needle ||
        `${nvr.name} ${nvr.host}:${nvr.port}`.toLowerCase().includes(needle)),
  );
};

export const countByServer = (nvrs: NvrRecord[], filters: Filters) => {
  const counts: Record<string, number> = {};
  for (const nvr of filterNvrs(nvrs, { ...filters, server: ALL })) {
    counts[nvr.edgeServerId] = (counts[nvr.edgeServerId] ?? 0) + 1;
  }
  return counts;
};
