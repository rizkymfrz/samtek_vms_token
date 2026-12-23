"use client";
import { PlusIcon, Trash2Icon, ZapIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { SidePanel } from "@/components/layout/side-panel";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useFailureToast } from "@/hooks/use-failure-toast";
import { ActionDialog, type DialogTarget } from "./action-dialog";
import { ActionFilterPanel } from "./action-filter-panel";
import { ActionNav } from "./action-nav";
import { ActionTable } from "./action-table";
import { useActionActions } from "../hooks/use-action-actions";
import { useActions } from "../hooks/use-actions";
import { reasonText } from "../lib/calls";
import {
  countByServer,
  DEFAULT_FILTERS,
  filterActions,
  type Filters,
} from "../lib/filter-actions";
import type { ActionRecord, ActionsData, ActionTestCall } from "../types";

const PAGE_SIZE = 20;

export const ActionsView = ({ data }: { data: ActionsData }) => {
  const { data: current } = useActions(data);
  const { actions, servers, failures } = current;
  useFailureToast(
    "Some data did not load",
    failures.map((failure) => `${failure.source}: ${failure.message}`),
  );
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [page, setPage] = useState(0);
  const {
    save,
    remove,
    test,
    release,
    saveError,
    removeError,
    testError,
    releaseError,
  } = useActionActions();
  const [dialog, setDialog] = useState<DialogTarget>(null);
  const linkedId = useSearchParams().get("id");
  const [syncedId, setSyncedId] = useState<string | null>(null);
  if (linkedId !== syncedId) {
    setSyncedId(linkedId);
    const linked = actions.find(
      (action) => `${action.edgeServerId}-${action.id}` === linkedId,
    );
    if (linked) setDialog(linked);
  }
  const [pendingDelete, setPendingDelete] = useState<ActionRecord | null>(null);
  useFailureToast("Failed to delete the action", [removeError]);
  useFailureToast("Failed to test the action", [testError]);
  useFailureToast("Failed to release the action", [releaseError]);
  const report = (title: string, call: ActionTestCall | undefined) =>
    toast.add({
      title,
      description:
        call?.status === "success"
          ? undefined
          : reasonText(call?.reason ?? null),
      type: call?.status === "success" ? "success" : "warning",
    });
  const runTest = (action: ActionRecord) =>
    test.mutate(action, {
      onSuccess: (calls) =>
        report(
          calls[0]?.status === "success"
            ? `Test sent to ${action.name}`
            : `Test to ${action.name} did not go through`,
          calls[0],
        ),
    });
  const runRelease = (action: ActionRecord) =>
    release.mutate(action, {
      onSuccess: (calls) =>
        report(
          calls[0]?.status === "success"
            ? `Released ${action.name}`
            : `${action.name} was not released`,
          calls[0],
        ),
    });
  const matches = useMemo(
    () => filterActions(actions, filters),
    [actions, filters],
  );
  const counts = useMemo(
    () => countByServer(actions, filters),
    [actions, filters],
  );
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
        <ActionNav />
        <ActionFilterPanel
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
          noun="actions"
          page={safePage}
          pageSize={PAGE_SIZE}
          total={matches.length}
          onPageChange={setPage}
        >
          <Button onClick={() => setDialog("new")}>
            <PlusIcon />
            Add action
          </Button>
        </ListToolbar>
        {matches.length === 0 ? (
          <EmptyState
            icon={<ZapIcon />}
            title={actions.length === 0 ? "No actions" : "No actions found"}
            description={
              actions.length === 0
                ? "Add the first one."
                : "No actions match the filters."
            }
          />
        ) : (
          <div className="flex flex-col overflow-hidden rounded border lg:min-h-0 lg:flex-1">
            <ActionTable
              actions={visible}
              servers={servers}
              isBusy={test.isPending || release.isPending}
              onSelect={setDialog}
              onTest={runTest}
              onRelease={runRelease}
              onDelete={setPendingDelete}
            />
          </div>
        )}
        <ActionDialog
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
          title="Delete this action?"
          description="The action is removed from its edge server. An action used by a camera rule cannot be deleted."
          confirmLabel="Delete action"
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
