"use client";
import { StatusDot } from "@/components/shared/status-dot";
import { useNvrHealth } from "@/features/edge-status";

const LABEL = {
  online: "Online",
  offline: "Offline",
  unknown: "Unknown",
} as const;

const DOT = {
  online: "live",
  offline: "danger",
  unknown: "offline",
} as const;

const REASON: Record<string, string> = {
  unreachable: "The NVR does not answer.",
  unauthorized: "The NVR refused the username or password.",
};

export const NvrStatus = ({
  edgeServerId,
  nvrId,
}: {
  edgeServerId: string;
  nvrId: string;
}) => {
  const health = useNvrHealth(edgeServerId, nvrId);
  const status = health?.status ?? "unknown";
  return (
    <span
      title={health?.reason ? REASON[health.reason] : undefined}
      className="flex items-center gap-2 whitespace-nowrap"
    >
      <StatusDot status={DOT[status]} />
      {LABEL[status]}
    </span>
  );
};
