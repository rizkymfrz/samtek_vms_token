import { CentralError, createCentralClient } from "@/lib/api/central-client";
import { fetchAllPages } from "@/lib/api/central-pages";
import { requireAccessToken } from "@/lib/auth/session";
import { templateSchema } from "../schemas/template";
import type { TemplateRecord } from "../types";

export const getTemplates = async (): Promise<TemplateRecord[]> =>
  fetchAllPages(
    createCentralClient(await requireAccessToken()),
    "/v1/email-templates",
    templateSchema,
  );

export const getTemplatesIfAllowed = () =>
  getTemplates().catch((error: unknown) => {
    if (error instanceof CentralError && error.status === 403) return null;
    throw error;
  });
