import { connection } from "next/server";
import type { ReactNode } from "react";
import { redirectIfUnauthorized } from "@/lib/auth/guard";
import { getStorageIfAllowed } from "../services/get-storage";
import type { StorageData } from "../types";

export const StorageGate = async ({
  render,
}: {
  render: (data: StorageData) => ReactNode;
}) => {
  await connection();
  const data = await redirectIfUnauthorized(getStorageIfAllowed());
  if (!data) {
    return (
      <p className="p-8 text-center text-xs text-muted-foreground">
        You do not have permission to view storage.
      </p>
    );
  }
  return render(data);
};
