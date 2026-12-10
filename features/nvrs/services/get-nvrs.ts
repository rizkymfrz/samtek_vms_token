import {
  CentralError,
  createCentralClient,
  failureMessage,
} from "@/lib/api/central-client";
import { fetchAllPages } from "@/lib/api/central-pages";
import { getCentralServers } from "@/lib/api/edge-registry";
import { requireAccessToken } from "@/lib/auth/session";
import { nvrSchema } from "../schemas/nvr";
import type { NvrFailure, NvrRecord, NvrsData } from "../types";

export const getNvrs = async (): Promise<NvrsData> => {
  const token = await requireAccessToken();
  const client = createCentralClient(token);
  const servers = await getCentralServers(token);
  const settled = await Promise.allSettled(
    servers.map((server) =>
      fetchAllPages(client, `/v1/edge-servers/${server.id}/nvrs`, nvrSchema),
    ),
  );
  const nvrs: NvrRecord[] = [];
  const failures: NvrFailure[] = [];
  let denied = 0;
  settled.forEach((outcome, index) => {
    if (outcome.status === "fulfilled") {
      nvrs.push(...outcome.value);
      return;
    }
    if (
      outcome.reason instanceof CentralError &&
      outcome.reason.status === 403
    ) {
      denied++;
    }
    const { id, name } = servers[index];
    console.error(`[nvrs server ${id}]`, outcome.reason);
    failures.push({ source: name, message: failureMessage(outcome.reason) });
  });
  if (servers.length > 0 && denied === servers.length) {
    throw new CentralError("Forbidden", 403, "FORBIDDEN");
  }
  return {
    nvrs,
    servers: servers.map(({ id, name }) => ({ id, name })),
    failures,
  };
};

export const getNvrsIfAllowed = () =>
  getNvrs().catch((error: unknown) => {
    if (error instanceof CentralError && error.status === 403) return null;
    throw error;
  });
