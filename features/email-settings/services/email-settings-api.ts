import axios from "axios";
import { http } from "@/lib/axios/browser-client";
import type { EmailSettings, UpdateEmailSettingsInput } from "../types";

const PATH = "/api/settings/email";

export const fetchEmailSettings = async () =>
  (await http.get<EmailSettings>(PATH)).data;

export const updateEmailSettings = async (payload: UpdateEmailSettingsInput) =>
  (await http.patch<EmailSettings>(PATH, payload)).data;

export const clearEmailSettings = async () => {
  await http.delete(PATH);
};

export const sendTestEmail = async (to: string) => {
  await http.post(`${PATH}/test`, { to });
};

export const isForbidden = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 403;
