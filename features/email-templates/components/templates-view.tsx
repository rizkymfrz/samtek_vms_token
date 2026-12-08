"use client";
import { MailIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Button } from "@/components/ui/button";
import { useFailureToast } from "@/hooks/use-failure-toast";
import { messageOf } from "@/lib/axios/browser-client";
import { type DialogTarget, TemplateDialog } from "./template-dialog";
import { TemplateTable } from "./template-table";
import { useEmailTemplates } from "../hooks/use-email-templates";
import { useTemplateActions } from "../hooks/use-template-actions";
import {
  hasChanges,
  toCreatePayload,
  toUpdatePayload,
} from "../lib/edit-template";
import type { TemplateRecord } from "../types";

const PAGE_SIZE = 20;

export const TemplatesView = ({
  templates: initial,
}: {
  templates: TemplateRecord[];
}) => {
  const { data: templates } = useEmailTemplates(initial);
  const { create, update, remove, saveError, removeError } =
    useTemplateActions();
  const [page, setPage] = useState(0);
  const [dialog, setDialog] = useState<DialogTarget>(null);
  const [pendingDelete, setPendingDelete] = useState<TemplateRecord | null>(
    null,
  );
  const [toggleError, setToggleError] = useState<string | null>(null);
  useFailureToast("Failed to delete the template", [removeError]);
  useFailureToast("Failed to update the template", [toggleError]);
  const pages = Math.max(1, Math.ceil(templates.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const visible = templates.slice(
    safePage * PAGE_SIZE,
    (safePage + 1) * PAGE_SIZE,
  );
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:min-h-0">
      <ListToolbar
        noun="templates"
        page={safePage}
        pageSize={PAGE_SIZE}
        total={templates.length}
        onPageChange={setPage}
      >
        <Button onClick={() => setDialog("new")}>
          <PlusIcon />
          Add template
        </Button>
      </ListToolbar>
      {templates.length === 0 ? (
        <EmptyState
          icon={<MailIcon />}
          title="No templates"
          description="Alarm emails use the default email until you add one."
        />
      ) : (
        <div className="flex flex-col overflow-hidden rounded border lg:min-h-0 lg:flex-1">
          <TemplateTable
            templates={visible}
            isToggling={update.isPending}
            onSelect={setDialog}
            onToggle={(template) => {
              setToggleError(null);
              update.mutate(
                { template, patch: { isActive: !template.isActive } },
                { onError: (error) => setToggleError(messageOf(error)) },
              );
            }}
            onDelete={setPendingDelete}
          />
        </div>
      )}
      <TemplateDialog
        target={dialog}
        isPending={create.isPending || update.isPending}
        error={saveError}
        onClose={() => {
          setDialog(null);
          create.reset();
          update.reset();
        }}
        onSave={async (draft, original) => {
          try {
            if (!original) {
              await create.mutateAsync(toCreatePayload(draft));
            } else {
              const patch = toUpdatePayload(draft, original);
              if (hasChanges(patch)) {
                await update.mutateAsync({ template: original, patch });
              }
            }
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
        title="Delete this template?"
        description="Alarms of this analytic are sent with the default email instead."
        confirmLabel="Delete template"
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) remove.mutate(pendingDelete);
          setPendingDelete(null);
        }}
      />
    </div>
  );
};
