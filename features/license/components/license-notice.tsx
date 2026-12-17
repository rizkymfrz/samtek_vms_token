"use client";
import { useFailureToast } from "@/hooks/use-failure-toast";
import { useLicense } from "../hooks/use-license";
import { viewingBlockedMessage } from "../lib/viewing";

export const LicenseNotice = ({
  serverId,
  serverName,
}: {
  serverId: string;
  serverName?: string;
}) => {
  const { data } = useLicense(serverId);
  const message = viewingBlockedMessage(data, serverName);
  useFailureToast("Live view is blocked", [message]);
  return null;
};
