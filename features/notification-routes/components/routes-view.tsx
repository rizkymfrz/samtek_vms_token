"use client";
import { PlusIcon, RouteIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Button } from "@/components/ui/button";
import { useAnalyticDirectory } from "@/features/analytic-catalog";
import { useFailureToast } from "@/hooks/use-failure-toast";
import { type DialogTarget, RouteDialog } from "./route-dialog";
import { RouteTable } from "./route-table";
import { useNotificationRoutes } from "../hooks/use-notification-routes";
import { useRouteActions } from "../hooks/use-route-actions";
import type { RouteRecord, RoutesData } from "../types";

const PAGE_SIZE = 20;

export const RoutesView = ({ data }: { data: RoutesData }) => {
  const { data: current } = useNotificationRoutes(data);
  const { routes, failures } = current;
  const catalog = useAnalyticDirectory();
  useFailureToast(
    "Some data did not load",
    failures.map((failure) => `${failure.source}: ${failure.message}`),
  );
  const { save, remove, toggle, saveError, removeError, toggleError } =
    useRouteActions(current.devices);
  const [page, setPage] = useState(0);
  const [dialog, setDialog] = useState<DialogTarget>(null);
  const [pendingDelete, setPendingDelete] = useState<RouteRecord | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  useFailureToast("Saved with a problem", [warning]);
  useFailureToast("Failed to delete the route", [removeError]);
  useFailureToast("Failed to update the route", [toggleError]);
  const pages = Math.max(1, Math.ceil(routes.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const visible = routes.slice(
    safePage * PAGE_SIZE,
    (safePage + 1) * PAGE_SIZE,
  );
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:min-h-0">
      <ListToolbar
        noun="routes"
        page={safePage}
        pageSize={PAGE_SIZE}
        total={routes.length}
        onPageChange={setPage}
      >
        <Button onClick={() => setDialog("new")}>
          <PlusIcon />
          Add route
        </Button>
      </ListToolbar>
      {routes.length === 0 ? (
        <EmptyState
          icon={<RouteIcon />}
          title="No routes"
          description="Add the first one."
        />
      ) : (
        <div className="flex flex-col overflow-hidden rounded border lg:min-h-0 lg:flex-1">
          <RouteTable
            routes={visible}
            data={current}
            catalog={catalog}
            isToggling={toggle.isPending}
            onSelect={setDialog}
            onToggle={toggle.mutate}
            onDelete={setPendingDelete}
          />
        </div>
      )}
      <RouteDialog
        target={dialog}
        data={current}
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
        title="Delete this route?"
        description="Alarms that matched this route are no longer sent to its recipients."
        confirmLabel="Delete route"
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) remove.mutate(pendingDelete);
          setPendingDelete(null);
        }}
      />
    </div>
  );
};
