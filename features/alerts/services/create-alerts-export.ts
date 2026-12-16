import type { Readable } from "node:stream";
import { getBinaryFromEdge } from "@/lib/api/edge-client";
import { getEdgeServers } from "@/lib/api/edge-registry";
import { requireAccessToken } from "@/lib/auth/session";
import { getAlerts } from "./get-alerts";
import { statsOf } from "../lib/alert-stats";
import { buildAlertsPdf } from "../lib/build-pdf";
import { buildAlertsWorkbook } from "../lib/build-xlsx";
import { chunkRows } from "../lib/chunk-rows";
import { matchAlerts } from "../lib/filter-alerts";
import { loadSnapshots } from "../lib/load-snapshots";
import {
  ALERT_EXPORT_EXCEL_IMAGE_MAX_ROWS,
  ALERT_EXPORT_PDF_PART_ROWS,
  type AlertExportQuery,
} from "../schemas/export-query";

type AlertsExport =
  | { kind: "xlsx"; stem: string; stream: Readable }
  | {
      kind: "pdf";
      stem: string;
      parts: { name: string; build: () => Promise<Uint8Array<ArrayBuffer>> }[];
    };

export const createAlertsExport = async (
  query: AlertExportQuery,
): Promise<AlertsExport> => {
  const data = await getAlerts({ since: query.since, until: query.until });
  const rows = matchAlerts(data.rows, query);
  const stem = `alarms_${new Date().toISOString().slice(0, 10)}`;
  const report = {
    stats: statsOf(rows),
    since: query.since,
    until: query.until,
    note: query.note,
  };
  const edges = new Map(
    (await getEdgeServers(await requireAccessToken())).map((edge) => [
      edge.id,
      edge,
    ]),
  );
  if (query.format === "xlsx") {
    const snapshots =
      rows.length <= ALERT_EXPORT_EXCEL_IMAGE_MAX_ROWS
        ? await loadSnapshots(rows, edges, getBinaryFromEdge)
        : undefined;
    return {
      kind: "xlsx",
      stem,
      stream: await buildAlertsWorkbook(rows, report, data.now, snapshots),
    };
  }
  const chunks =
    rows.length > ALERT_EXPORT_PDF_PART_ROWS
      ? chunkRows(rows, ALERT_EXPORT_PDF_PART_ROWS)
      : [rows];
  return {
    kind: "pdf",
    stem,
    parts: chunks.map((part, index) => ({
      name: `${stem}_part-${index + 1}-of-${chunks.length}`,
      build: async () =>
        new Uint8Array(
          await buildAlertsPdf(
            part,
            data.now,
            await loadSnapshots(part, edges, getBinaryFromEdge),
            chunks.length > 1
              ? { ...report, part: { index: index + 1, total: chunks.length } }
              : report,
          ),
        ),
    })),
  };
};
