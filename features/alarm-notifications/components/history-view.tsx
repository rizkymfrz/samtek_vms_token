"use client";
import { SendIcon, ServerIcon } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Pick } from "@/components/shared/pick";
import { Spinner } from "@/components/ui/spinner";
import { useFailureToast } from "@/hooks/use-failure-toast";
import { messageOf } from "@/lib/axios/browser-client";
import { HistoryTable } from "./history-table";
import { useAlarmHistory } from "../hooks/use-alarm-history";
import { HISTORY_PAGE_SIZE } from "../lib/constants";
import type { HistoryData } from "../types";

export const HistoryView = ({ data }: { data: HistoryData }) => {
  const [serverId, setServerId] = useState(data.servers[0]?.id ?? null);
  const [page, setPage] = useState(0);
  const history = useAlarmHistory(serverId, page, data.initial);
  useFailureToast("Failed to load the history", [
    history.error ? messageOf(history.error) : null,
  ]);
  const alarms = history.data?.items ?? [];
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:min-h-0">
      <ListToolbar
        noun="alarms"
        page={page}
        pageSize={HISTORY_PAGE_SIZE}
        total={history.data?.total ?? 0}
        onPageChange={setPage}
      >
        <Pick
          label="Edge server"
          icon={ServerIcon}
          items={data.servers.map((server) => ({
            value: server.id,
            label: server.name,
          }))}
          value={serverId ?? ""}
          onChange={(id) => {
            setServerId(id);
            setPage(0);
          }}
          isDisabled={data.servers.length === 0}
        />
      </ListToolbar>
      {history.isPending && serverId ? (
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      ) : alarms.length === 0 ? (
        <EmptyState
          icon={<SendIcon />}
          title="No notifications"
          description="Alarms sent to contacts appear here for 7 days."
        />
      ) : (
        <div className="flex flex-col overflow-hidden rounded border lg:min-h-0 lg:flex-1">
          <HistoryTable alarms={alarms} />
        </div>
      )}
    </div>
  );
};
