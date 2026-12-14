"use client";
import { HardDriveIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { SidePanel } from "@/components/layout/side-panel";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Button } from "@/components/ui/button";
import { useFailureToast } from "@/hooks/use-failure-toast";
import { type DialogTarget, NvrDialog } from "./nvr-dialog";
import { NvrFilterPanel } from "./nvr-filter-panel";
import { NvrTable } from "./nvr-table";
import { useNvrActions } from "../hooks/use-nvr-actions";
import { useNvrs } from "../hooks/use-nvrs";
import {
  countByServer,
  DEFAULT_FILTERS,
  filterNvrs,
  type Filters,
} from "../lib/filter-nvrs";
import type { NvrRecord, NvrsData } from "../types";

const PAGE_SIZE = 20;

export const NvrsView = ({ data }: { data: NvrsData }) => {
  const { data: current } = useNvrs(data);
  const { nvrs, servers, failures } = current;
  useFailureToast(
    "Some data did not load",
    failures.map((failure) => `${failure.source}: ${failure.message}`),
  );
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [page, setPage] = useState(0);
  const { save, remove, saveError, removeError } = useNvrActions();
  const [dialog, setDialog] = useState<DialogTarget>(null);
  const linkedId = useSearchParams().get("id");
  const [syncedId, setSyncedId] = useState<string | null>(null);
  if (linkedId !== syncedId) {
    setSyncedId(linkedId);
    const linked = nvrs.find(
      (nvr) => `${nvr.edgeServerId}-${nvr.id}` === linkedId,
    );
    if (linked) setDialog(linked);
  }
  const [pendingDelete, setPendingDelete] = useState<NvrRecord | null>(null);
  useFailureToast("Failed to delete the NVR", [removeError]);
  const matches = useMemo(() => filterNvrs(nvrs, filters), [nvrs, filters]);
  const counts = useMemo(() => countByServer(nvrs, filters), [nvrs, filters]);
  const change = (patch: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(0);
  };
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const visible = matches.slice(
    safePage * PAGE_SIZE,
    (safePage + 1) * PAGE_SIZE,
  );
  return (
    <PageShell>
      <SidePanel>
        <NvrFilterPanel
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
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:min-h-0">
        <ListToolbar
          noun="NVRs"
          page={safePage}
          pageSize={PAGE_SIZE}
          total={matches.length}
          onPageChange={setPage}
        >
          <Button onClick={() => setDialog("new")}>
            <PlusIcon />
            Add NVR
          </Button>
        </ListToolbar>
        {matches.length === 0 ? (
          <EmptyState
            icon={<HardDriveIcon />}
            title={nvrs.length === 0 ? "No NVRs" : "No NVRs found"}
            description={
              nvrs.length === 0
                ? "Add the first one."
                : "No NVRs match the filters."
            }
          />
        ) : (
          <div className="flex flex-col overflow-hidden rounded border lg:min-h-0 lg:flex-1">
            <NvrTable
              nvrs={visible}
              servers={servers}
              onSelect={setDialog}
              onDelete={setPendingDelete}
            />
          </div>
        )}
        <NvrDialog
          target={dialog}
          servers={servers}
          isPending={save.isPending}
          error={saveError}
          onClose={() => {
            setDialog(null);
            save.reset();
          }}
          onSave={async (draft, original) => {
            try {
              await save.mutateAsync({ draft, original });
              setDialog(null);
            } catch {
              return;
            }
          }}
        />
        <ConfirmDialog
          icon={Trash2Icon}
          variant="destructive"
          isOpen={pendingDelete !== null}
          title="Delete this NVR?"
          description="The NVR is removed from its edge server."
          confirmLabel="Delete NVR"
          onClose={() => setPendingDelete(null)}
          onConfirm={() => {
            if (pendingDelete) remove.mutate(pendingDelete);
            setPendingDelete(null);
          }}
        />
      </div>
    </PageShell>
  );
};
