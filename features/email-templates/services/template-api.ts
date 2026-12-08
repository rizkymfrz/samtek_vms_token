import { http } from "@/lib/axios/browser-client";
import type {
  CreateTemplateInput,
  DefaultTemplate,
  PreviewInput,
  PreviewResult,
  TemplateRecord,
  UpdateTemplateInput,
} from "../types";

export const createTemplate = async (payload: CreateTemplateInput) =>
  (await http.post<TemplateRecord>("/api/email-templates", payload)).data;

export const updateTemplate = async (
  id: string,
  payload: UpdateTemplateInput,
) => {
  await http.patch(`/api/email-templates/${id}`, payload);
};

export const deleteTemplate = async (id: string) => {
  await http.delete(`/api/email-templates/${id}`);
};

export const previewTemplate = async (payload: PreviewInput) =>
  (await http.post<PreviewResult>("/api/email-templates/preview", payload))
    .data;

export const fetchDefaultTemplate = async () =>
  (await http.get<DefaultTemplate>("/api/email-templates/default")).data;
