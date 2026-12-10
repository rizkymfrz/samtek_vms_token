import { connection } from "next/server";
import type { ReactNode } from "react";
import { redirectIfUnauthorized } from "@/lib/auth/guard";
import { getNvrsIfAllowed } from "../services/get-nvrs";
import type { NvrsData } from "../types";

export const NvrsGate = async ({
  render,
}: {
  render: (data: NvrsData) => ReactNode;
}) => {
  await connection();
  const data = await redirectIfUnauthorized(getNvrsIfAllowed());
  if (!data) {
    return (
      <p className="p-8 text-center text-xs text-muted-foreground">
        You do not have permission to view NVRs.
      </p>
    );
  }
  return render(data);
};
