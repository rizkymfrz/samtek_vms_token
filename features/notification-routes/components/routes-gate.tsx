import { connection } from "next/server";
import type { ReactNode } from "react";
import { redirectIfUnauthorized } from "@/lib/auth/guard";
import { getRoutesIfAllowed } from "../services/get-routes";
import type { RoutesData } from "../types";

export const RoutesGate = async ({
  render,
}: {
  render: (data: RoutesData) => ReactNode;
}) => {
  await connection();
  const data = await redirectIfUnauthorized(getRoutesIfAllowed());
  if (!data) {
    return (
      <p className="p-8 text-center text-xs text-muted-foreground">
        You do not have permission to view routes.
      </p>
    );
  }
  return render(data);
};
