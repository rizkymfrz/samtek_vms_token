"use client";
import { PlusIcon, Trash2Icon, ZapIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useFailureToast } from "@/hooks/use-failure-toast";
import { ActionDialog, type DialogTarget } from "./action-dialog";
import { ActionTable } from "./action-table";
import { useActionActions } from "../hooks/use-action-actions";
import { useActions } from "../hooks/use-actions";
import { reasonText } from "../lib/calls";
import type { ActionRecord, ActionsData, ActionTestCall } from "../types";

const PAGE_SIZE = 20;

export const ActionsView = ({ data }: { data: ActionsData }) => {
  const { data: current } = useActions(data);
  const { actions, servers, failures } = current;
  useFailureToast(
    "Some data did not load",
    failures.map((failure) => `${failure.source}: ${failure.message}`),
  );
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
          : `${reasonText(call?.reason ?? null)}.`,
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
  const pages = Math.max(1, Math.ceil(actions.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const visible = actions.slice(
    safePage * PAGE_SIZE,
    (safePage + 1) * PAGE_SIZE,
  );
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:min-h-0">
      <ListToolbar
        noun="actions"
        page={safePage}
        pageSize={PAGE_SIZE}
        total={actions.length}
        onPageChange={setPage}
      >
        <Button onClick={() => setDialog("new")}>
          <PlusIcon />
          Add action
        </Button>
      </ListToolbar>
      {actions.length === 0 ? (
        <EmptyState
          icon={<ZapIcon />}
          title="No actions"
          description="Add the first one."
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
        description="The action is removed from its edge server."
        confirmLabel="Delete action"
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) remove.mutate(pendingDelete);
          setPendingDelete(null);
        }}
      />
    </div>
  );
};
