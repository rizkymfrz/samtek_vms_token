import type { DiskRow, StorageServer } from "../types";

export const ALL = "all";

export type Filters = {
  query: string;
  access: string;
  server: string;
};

export const DEFAULT_FILTERS: Filters = {
  query: "",
  access: ALL,
  server: ALL,
};

export const isFiltered = (filters: Filters) =>
  filters.query.trim() !== "" ||
  filters.access !== ALL ||
  filters.server !== ALL;

const matchesAccess = (row: DiskRow, access: string) => {
  if (access === "allowed") return !!row.allowed?.isEnabled;
  if (access === "disabled") return !!row.allowed && !row.allowed.isEnabled;
  if (access === "not-allowed") return !row.allowed;
  return true;
};

export const filterDisks = (rows: DiskRow[], filters: Filters) => {
  const needle = filters.query.trim().toLowerCase();
  return rows.filter(
    (row) =>
      matchesAccess(row, filters.access) &&
      (filters.server === ALL || row.serverId === filters.server) &&
      (!needle ||
        `${row.name} ${row.device ?? ""} ${row.uuid ?? ""}`
          .toLowerCase()
          .includes(needle)),
  );
};

export const countByServer = (rows: DiskRow[], filters: Filters) => {
  const counts: Record<string, number> = {};
  for (const row of filterDisks(rows, { ...filters, server: ALL })) {
    counts[row.serverId] = (counts[row.serverId] ?? 0) + 1;
  }
  return counts;
};

export const targetServer = (servers: StorageServer[], selected: string) =>
  servers.find((server) => server.id === selected) ??
  (servers.length === 1 ? servers[0] : null);
