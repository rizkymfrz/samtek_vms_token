import { http } from "@/lib/axios/browser-client";

export type LicenseServer = { id: string; name: string };

export const fetchLicenseServers = async (): Promise<LicenseServer[]> =>
  (
    await http.get<{ servers: LicenseServer[] }>("/api/servers")
  ).data.servers.map(({ id, name }) => ({ id, name }));
