"use client";
import { useMutation } from "@tanstack/react-query";
import { messageOf } from "@/lib/axios/browser-client";
import { previewTemplate } from "../services/template-api";

export const useTemplatePreview = () => {
  const preview = useMutation({ mutationFn: previewTemplate });
  return {
    preview,
    previewError: preview.error ? messageOf(preview.error) : null,
  };
};
