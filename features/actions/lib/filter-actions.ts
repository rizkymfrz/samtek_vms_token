import { PROTOCOL_LABEL, targetOf } from "./protocols";
import type { ActionRecord } from "../types";

export const ALL = "all";

export type Filters = {
  query: string;
  status: string;
  protocol: string;
  server: string;
};

export const DEFAULT_FILTERS: Filters = {
  query: "",
  status: ALL,
  protocol: ALL,
  server: ALL,
};

export const isFiltered = (filters: Filters) =>
  filters.query.trim() !== "" ||
  filters.status !== ALL ||
  filters.protocol !== ALL ||
  filters.server !== ALL;

export const filterActions = (actions: ActionRecord[], filters: Filters) => {
  const needle = filters.query.trim().toLowerCase();
  return actions.filter(
    (action) =>
      (filters.status === ALL ||
        action.isEnabled === (filters.status === "enabled")) &&
      (filters.protocol === ALL || action.protocol === filters.protocol) &&
      (filters.server === ALL || action.edgeServerId === filters.server) &&
      (!needle ||
        `${action.name} ${targetOf(action)} ${PROTOCOL_LABEL[action.protocol]}`
          .toLowerCase()
          .includes(needle)),
  );
};

export const countByServer = (actions: ActionRecord[], filters: Filters) => {
  const counts: Record<string, number> = {};
  for (const action of filterActions(actions, { ...filters, server: ALL })) {
    counts[action.edgeServerId] = (counts[action.edgeServerId] ?? 0) + 1;
  }
  return counts;
};
