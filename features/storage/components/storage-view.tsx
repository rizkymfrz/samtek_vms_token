"use client";
import { DatabaseIcon, PlayIcon, SettingsIcon, Trash2Icon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { SidePanel } from "@/components/layout/side-panel";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Button } from "@/components/ui/button";
import { mqttConfig } from "@/config/mqtt";
import { useEdgeStatus } from "@/features/edge-status";
import { StorageCard } from "@/features/servers/components/storage-card";
import { toMetrics } from "@/features/servers/lib/edge-metrics";
import { useFailureToast } from "@/hooks/use-failure-toast";
import { BackupStatusCard } from "./backup-status-card";
import { type DialogTarget, DiskDialog } from "./disk-dialog";
import { DiskTable } from "./disk-table";
import { DiskUsageCard } from "./disk-usage-card";
import { SettingsDialog, type SettingsTarget } from "./settings-dialog";
import { StorageFilterPanel } from "./storage-filter-panel";
import { useStorage } from "../hooks/use-storage";
import { useStorageActions } from "../hooks/use-storage-actions";
import { buildRows } from "../lib/disk-rows";
import { serverDisks } from "../lib/disk-usage";
import { newDraft, toDraft } from "../lib/edit-disk";
import { DEFAULT_SETTINGS } from "../lib/edit-settings";
import {
  ALL,
  countByServer,
  DEFAULT_FILTERS,
  filterDisks,
  type Filters,
  targetServer,
} from "../lib/filter-disks";
import type { DiskRow, StorageData } from "../types";

const PAGE_SIZE = 20;
const START_WAIT_MS = 15_000;

export const StorageView = ({ data }: { data: StorageData }) => {
  const { data: current } = useStorage(data);
  const { servers, failures } = current;
  useFailureToast(
    "Some data did not load",
    failures.map((failure) => `${failure.source}: ${failure.message}`),
  );
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [page, setPage] = useState(0);
  const {
    save,
    saveSettings,
    remove,
    run,
    prepare,
    saveError,
    settingsError,
    ...errors
  } = useStorageActions();
  const [settingsTarget, setSettingsTarget] = useState<SettingsTarget>(null);
  const [starting, setStarting] = useState<string[]>([]);
  const [dialog, setDialog] = useState<DialogTarget>(null);
  const [pendingRemove, setPendingRemove] = useState<DiskRow | null>(null);
  useFailureToast("Failed to remove the disk", [errors.removeError]);
  useFailureToast("Failed to start the backup", [errors.runError]);
  useFailureToast("Failed to prepare the disk", [errors.prepareError]);
  const { entries, recording } = useEdgeStatus();
  const rows = useMemo(() => buildRows(servers), [servers]);
  const matches = useMemo(() => filterDisks(rows, filters), [rows, filters]);
  const counts = useMemo(() => countByServer(rows, filters), [rows, filters]);
  const change = (patch: Partial<Filters>) => {
    setFilters((previous) => ({ ...previous, ...patch }));
    setPage(0);
  };
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const visible = matches.slice(
    safePage * PAGE_SIZE,
    (safePage + 1) * PAGE_SIZE,
  );
  const target = targetServer(servers, filters.server);
  const runningIds = servers
    .filter((server) => server.report?.state === "running")
    .map((server) => server.id);
  if (starting.some((id) => runningIds.includes(id))) {
    setStarting(starting.filter((id) => !runningIds.includes(id)));
  }
  const isStarting =
    !!target &&
    (starting.includes(target.id) || runningIds.includes(target.id));
  const startBackup = (serverId: string) =>
    run.mutate(serverId, {
      onSuccess: () => {
        setStarting((current) => [...current, serverId]);
        setTimeout(
          () =>
            setStarting((current) => current.filter((id) => id !== serverId)),
          START_WAIT_MS,
        );
      },
    });
  const shown = filters.server === ALL ? servers : [target].filter(Boolean);
  const open = (row: DiskRow) =>
    setDialog(
      row.allowed
        ? {
            serverId: row.serverId,
            original: row.allowed,
            draft: toDraft(row.allowed),
          }
        : row.uuid
          ? {
              serverId: row.serverId,
              original: null,
              draft: newDraft(row.uuid, row.plugged?.label ?? null),
            }
          : null,
    );
  const linkedId = useSearchParams().get("id");
  const [syncedId, setSyncedId] = useState<string | null>(null);
  if (linkedId !== syncedId) {
    setSyncedId(linkedId);
    const linked = rows.find((row) => row.key === linkedId);
    if (linked) open(linked);
  }
  return (
    <PageShell>
      <SidePanel>
        <StorageFilterPanel
          filters={filters}
          servers={servers}
          counts={counts}
          onChange={change}
          onClear={() => {
            setFilters(DEFAULT_FILTERS);
            setPage(0);
          }}
        />
      </SidePanel>
      <div className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-4 lg:min-h-0">
        <ListToolbar
          noun="disks"
          page={safePage}
          pageSize={PAGE_SIZE}
          total={matches.length}
          onPageChange={setPage}
        >
          <Button
            disabled={!target || run.isPending || isStarting}
            aria-description={
              target ? undefined : "Select an edge server to back up."
            }
            onClick={() => target && startBackup(target.id)}
          >
            <PlayIcon />
            {run.isPending || (isStarting && !runningIds.includes(target.id))
              ? "Starting backup…"
              : "Back up now"}
          </Button>
          <Button
            variant="secondary"
            disabled={!target}
            aria-description={
              target ? undefined : "Select an edge server to change."
            }
            onClick={() =>
              target &&
              setSettingsTarget({
                serverId: target.id,
                serverName: target.name,
                original:
                  target.settings ??
                  target.report?.settings ??
                  DEFAULT_SETTINGS,
              })
            }
          >
            <SettingsIcon />
            Backup settings
          </Button>
        </ListToolbar>
        {shown.map((server) => {
          if (!server) return null;
          const entry = entries.get(server.id);
          const empty =
            server.edge === "unreachable"
              ? "No data. The edge server is offline."
              : !entry
                ? mqttConfig
                  ? "Waiting for the first report."
                  : "Metrics are not available from the API yet."
                : undefined;
          return (
            <div key={server.id} className="flex flex-col gap-4">
              <BackupStatusCard server={server} />
              <div className="grid gap-4 md:grid-cols-2">
                <StorageCard
                  storage={
                    entry
                      ? toMetrics(
                          entry,
                          recording.get(server.id)?.retentionDays ?? null,
                        ).storage
                      : {
                          recordings: 0,
                          analytics: 0,
                          system: 0,
                          free: 0,
                          retentionDays: null,
                        }
                  }
                  empty={empty}
                />
                <DiskUsageCard disks={serverDisks(rows, server.id)} />
              </div>
            </div>
          );
        })}
        {matches.length === 0 ? (
          <EmptyState
            icon={<DatabaseIcon />}
            title={rows.length === 0 ? "No disks" : "No disks found"}
            description={
              rows.length === 0
                ? "Connect a disk to an edge server, then allow it."
                : "No disks match the filters."
            }
          />
        ) : (
          <div className="flex flex-col overflow-hidden rounded border lg:min-h-80 lg:flex-1">
            <DiskTable
              rows={visible}
              isBusy={prepare.isPending}
              onSelect={open}
              onPrepare={(row) =>
                row.plugged?.mount &&
                prepare.mutate({
                  serverId: row.serverId,
                  mount: row.plugged.mount,
                })
              }
              onRemove={setPendingRemove}
            />
          </div>
        )}
        <DiskDialog
          target={dialog}
          isPending={save.isPending}
          error={saveError}
          onClose={() => {
            setDialog(null);
            save.reset();
          }}
          onSave={async ({ serverId, original }, draft) => {
            try {
              await save.mutateAsync({ serverId, draft, original });
              setDialog(null);
            } catch {
              return;
            }
          }}
        />
        <SettingsDialog
          target={settingsTarget}
          isPending={saveSettings.isPending}
          error={settingsError}
          onClose={() => {
            setSettingsTarget(null);
            saveSettings.reset();
          }}
          onSave={async ({ serverId, original }, draft) => {
            try {
              await saveSettings.mutateAsync({ serverId, draft, original });
              setSettingsTarget(null);
            } catch {
              return;
            }
          }}
        />
        <ConfirmDialog
          icon={Trash2Icon}
          variant="destructive"
          isOpen={pendingRemove !== null}
          title="Remove this disk?"
          description="The edge server can no longer use the disk for backup."
          confirmLabel="Remove disk"
          onClose={() => setPendingRemove(null)}
          onConfirm={() => {
            if (pendingRemove?.allowed) remove.mutate(pendingRemove.allowed);
            setPendingRemove(null);
          }}
        />
      </div>
    </PageShell>
  );
};
