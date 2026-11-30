import { http } from "@/lib/axios/browser-client";
import type { AnalyticCatalog } from "../types";

export const fetchAnalyticCatalog = async () =>
  (await http.get<AnalyticCatalog>("/api/analytics")).data;
