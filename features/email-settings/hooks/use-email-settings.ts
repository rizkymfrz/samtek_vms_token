"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/config/query";
import { messageOf } from "@/lib/axios/browser-client";
import {
  clearEmailSettings,
  fetchEmailSettings,
  isForbidden,
  sendTestEmail,
  updateEmailSettings,
} from "../services/email-settings-api";

export const useEmailSettings = () => {
  const query = useQuery({
    queryKey: QUERY_KEYS.emailSettings,
    queryFn: fetchEmailSettings,
    retry: false,
  });
  return {
    settings: query.data,
    isLoading: query.isPending,
    isForbidden: isForbidden(query.error),
    loadError: query.error ? messageOf(query.error) : null,
  };
};

export const useEmailSettingsActions = () => {
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: updateEmailSettings,
    onSuccess: (settings) =>
      queryClient.setQueryData(QUERY_KEYS.emailSettings, settings),
  });
  const clear = useMutation({
    mutationFn: clearEmailSettings,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.emailSettings }),
  });
  const test = useMutation({ mutationFn: sendTestEmail });
  return {
    save,
    clear,
    test,
    saveError: save.error ? messageOf(save.error) : null,
    clearError: clear.error ? messageOf(clear.error) : null,
    testError: test.error ? messageOf(test.error) : null,
  };
};
