"use client";
import { useMutation } from "@tanstack/react-query";
import { messageOf } from "@/lib/axios/browser-client";
import { fetchDefaultTemplate } from "../services/template-api";

export const useDefaultTemplate = () => {
  const load = useMutation({ mutationFn: fetchDefaultTemplate });
  return { load, loadError: load.error ? messageOf(load.error) : null };
};
