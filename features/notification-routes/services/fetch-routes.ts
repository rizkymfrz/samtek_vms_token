import { http } from "@/lib/axios/browser-client";
import type { RoutesData } from "../types";

export const fetchRoutes = async () =>
  (await http.get<RoutesData>("/api/notification-routes")).data;
