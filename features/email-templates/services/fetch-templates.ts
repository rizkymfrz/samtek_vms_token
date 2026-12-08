import { http } from "@/lib/axios/browser-client";
import type { TemplateRecord } from "../types";

export const fetchTemplates = async () =>
  (await http.get<TemplateRecord[]>("/api/email-templates")).data;
