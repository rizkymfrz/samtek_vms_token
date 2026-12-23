import { http } from "@/lib/axios/browser-client";
import type { ActionsData } from "../types";

export const fetchActions = async () =>
  (await http.get<ActionsData>("/api/actions")).data;
