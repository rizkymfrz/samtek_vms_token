import { connection } from "next/server";
import type { ReactNode } from "react";
import { redirectIfUnauthorized } from "@/lib/auth/guard";
import { getHistoryIfAllowed } from "../services/get-history";
import type { HistoryData } from "../types";

export const HistoryGate = async ({
  render,
}: {
  render: (data: HistoryData) => ReactNode;
}) => {
  await connection();
  const data = await redirectIfUnauthorized(getHistoryIfAllowed());
  if (!data) {
    return (
      <p className="p-8 text-center text-xs text-muted-foreground">
        You do not have permission to view the notification history.
      </p>
    );
  }
  return render(data);
};
