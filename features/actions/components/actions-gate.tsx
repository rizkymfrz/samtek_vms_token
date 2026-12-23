import { connection } from "next/server";
import type { ReactNode } from "react";
import { redirectIfUnauthorized } from "@/lib/auth/guard";
import { getActionsIfAllowed } from "../services/get-actions";
import type { ActionsData } from "../types";

export const ActionsGate = async ({
  render,
}: {
  render: (data: ActionsData) => ReactNode;
}) => {
  await connection();
  const data = await redirectIfUnauthorized(getActionsIfAllowed());
  if (!data) {
    return (
      <p className="p-8 text-center text-xs text-muted-foreground">
        You do not have permission to view actions.
      </p>
    );
  }
  return render(data);
};
