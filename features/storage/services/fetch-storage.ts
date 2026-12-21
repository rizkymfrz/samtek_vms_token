import { http } from "@/lib/axios/browser-client";
import type { StorageData } from "../types";

export const fetchStorage = async () =>
  (await http.get<StorageData>("/api/storage")).data;
