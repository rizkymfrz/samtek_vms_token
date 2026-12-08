import { connection } from "next/server";
import type { ReactNode } from "react";
import { redirectIfUnauthorized } from "@/lib/auth/guard";
import { getTemplatesIfAllowed } from "../services/get-templates";
import type { TemplateRecord } from "../types";

export const TemplatesGate = async ({
  render,
}: {
  render: (templates: TemplateRecord[]) => ReactNode;
}) => {
  await connection();
  const templates = await redirectIfUnauthorized(getTemplatesIfAllowed());
  if (!templates) {
    return (
      <p className="p-8 text-center text-xs text-muted-foreground">
        You do not have permission to view templates.
      </p>
    );
  }
  return render(templates);
};
