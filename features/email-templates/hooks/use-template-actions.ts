"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/config/query";
import { messageOf } from "@/lib/axios/browser-client";
import {
  createTemplate,
  deleteTemplate,
  updateTemplate,
} from "../services/template-api";
import type {
  CreateTemplateInput,
  TemplateRecord,
  UpdateTemplateInput,
} from "../types";

export const useTemplateActions = () => {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.emailTemplates });
  const create = useMutation({
    mutationFn: (payload: CreateTemplateInput) => createTemplate(payload),
    onSuccess: refresh,
  });
  const update = useMutation({
    mutationFn: ({
      template,
      patch,
    }: {
      template: TemplateRecord;
      patch: UpdateTemplateInput;
    }) => updateTemplate(template.id, patch),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (template: TemplateRecord) => deleteTemplate(template.id),
    onSuccess: refresh,
  });
  return {
    create,
    update,
    remove,
    saveError: messageOrNull(create.error ?? update.error),
    removeError: messageOrNull(remove.error),
  };
};

const messageOrNull = (error: unknown) => (error ? messageOf(error) : null);
