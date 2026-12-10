"use client";
import { HardDriveIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Button } from "@/components/ui/button";
import { useFailureToast } from "@/hooks/use-failure-toast";
import { type DialogTarget, NvrDialog } from "./nvr-dialog";
import { NvrTable } from "./nvr-table";
import { useNvrActions } from "../hooks/use-nvr-actions";
import { useNvrs } from "../hooks/use-nvrs";
import type { NvrRecord, NvrsData } from "../types";

const PAGE_SIZE = 20;

export const NvrsView = ({ data }: { data: NvrsData }) => {
  const { data: current } = useNvrs(data);
  const { nvrs, servers, failures } = current;
  useFailureToast(
    "Some data did not load",
    failures.map((failure) => `${failure.source}: ${failure.message}`),
  );
  const [page, setPage] = useState(0);
  const { save, remove, saveError, removeError } = useNvrActions();
  const [dialog, setDialog] = useState<DialogTarget>(null);
  const [pendingDelete, setPendingDelete] = useState<NvrRecord | null>(null);
  useFailureToast("Failed to delete the NVR", [removeError]);
  const pages = Math.max(1, Math.ceil(nvrs.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const visible = nvrs.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:min-h-0">
      <ListToolbar
        noun="NVRs"
        page={safePage}
        pageSize={PAGE_SIZE}
        total={nvrs.length}
        onPageChange={setPage}
      >
        <Button onClick={() => setDialog("new")}>
          <PlusIcon />
          Add NVR
        </Button>
      </ListToolbar>
      {nvrs.length === 0 ? (
        <EmptyState
          icon={<HardDriveIcon />}
          title="No NVRs"
          description="Add the first one."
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
        description="The NVR is removed from its edge server. An NVR that a camera records to cannot be deleted."
        confirmLabel="Delete NVR"
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) remove.mutate(pendingDelete);
          setPendingDelete(null);
        }}
      />
    </div>
  );
};
