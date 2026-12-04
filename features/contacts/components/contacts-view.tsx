"use client";
import { ContactIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useMemo, useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Button } from "@/components/ui/button";
import { useFailureToast } from "@/hooks/use-failure-toast";
import { ContactDialog, type DialogTarget } from "./contact-dialog";
import { ContactTable } from "./contact-table";
import { useContactActions } from "../hooks/use-contact-actions";
import { useContacts } from "../hooks/use-contacts";
import type { ContactRecord, ContactsData } from "../types";

const PAGE_SIZE = 20;

export const ContactsView = ({ data }: { data: ContactsData }) => {
  const { data: current } = useContacts(data);
  const { contacts, users, failures } = current;
  useFailureToast(
    "Some data did not load",
    failures.map((failure) => `${failure.source}: ${failure.message}`),
  );
  const { save, remove, saveError, removeError } = useContactActions();
  const [page, setPage] = useState(0);
  const [dialog, setDialog] = useState<DialogTarget>(null);
  const [pendingDelete, setPendingDelete] = useState<ContactRecord | null>(
    null,
  );
  const [warning, setWarning] = useState<string | null>(null);
  useFailureToast("Saved with a problem", [warning]);
  useFailureToast("Failed to delete the contact", [removeError]);
  const takenUserIds = useMemo(
    () =>
      new Set(
        contacts.flatMap((contact) => (contact.userId ? [contact.userId] : [])),
      ),
    [contacts],
  );
  const pages = Math.max(1, Math.ceil(contacts.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const visible = contacts.slice(
    safePage * PAGE_SIZE,
    (safePage + 1) * PAGE_SIZE,
  );
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:min-h-0">
      <ListToolbar
        noun="contacts"
        page={safePage}
        pageSize={PAGE_SIZE}
        total={contacts.length}
        onPageChange={setPage}
      >
        <Button onClick={() => setDialog("new")}>
          <PlusIcon />
          Add contact
        </Button>
      </ListToolbar>
      {contacts.length === 0 ? (
        <EmptyState
          icon={<ContactIcon />}
          title="No contacts"
          description="Add the first one."
        />
      ) : (
        <div className="flex flex-col overflow-hidden rounded border lg:min-h-0 lg:flex-1">
          <ContactTable
            contacts={visible}
            users={users}
            onSelect={setDialog}
            onDelete={setPendingDelete}
          />
        </div>
      )}
      <ContactDialog
        target={dialog}
        users={users}
        takenUserIds={takenUserIds}
        isPending={save.isPending}
        error={saveError}
        onClose={() => {
          setDialog(null);
          save.reset();
        }}
        onSave={async (draft, original) => {
          try {
            const result = await save.mutateAsync({ draft, original });
            setWarning(result.warning);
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
        title="Delete this contact?"
        description="The contact stops receiving notifications, and its link to a user is released."
        confirmLabel="Delete contact"
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) remove.mutate(pendingDelete);
          setPendingDelete(null);
        }}
      />
    </div>
  );
};
