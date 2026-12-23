"use client";
import { PageShell } from "@/components/layout/page-shell";
import { SidePanel } from "@/components/layout/side-panel";
import { useFailureToast } from "@/hooks/use-failure-toast";
import { ActionNav } from "./action-nav";
import { CallsPanel } from "./calls-panel";
import { useActions } from "../hooks/use-actions";
import type { ActionsData } from "../types";

export const HistoryView = ({ data }: { data: ActionsData }) => {
  const { data: current } = useActions(data);
  useFailureToast(
    "Some data did not load",
    current.failures.map((failure) => `${failure.source}: ${failure.message}`),
  );
  return (
    <PageShell>
      <SidePanel>
        <ActionNav />
      </SidePanel>
      <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:min-h-0">
        <CallsPanel servers={current.servers} actions={current.actions} />
      </div>
    </PageShell>
  );
};
