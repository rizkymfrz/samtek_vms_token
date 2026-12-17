"use client";
import { LockIcon } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
  if (!message) return null;
  return (
    <Alert variant="destructive">
      <LockIcon />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
};
