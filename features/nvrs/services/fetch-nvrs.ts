import { http } from "@/lib/axios/browser-client";
import type { NvrsData } from "../types";

export const fetchNvrs = async () =>
  (await http.get<NvrsData>("/api/nvrs")).data;
