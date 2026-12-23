import {
  CentralError,
  createCentralClient,
  failureMessage,
} from "@/lib/api/central-client";
import { fetchAllPages } from "@/lib/api/central-pages";
import { getCentralServers } from "@/lib/api/edge-registry";
import { requireAccessToken } from "@/lib/auth/session";
import { actionSchema } from "../schemas/action";
import type { ActionFailure, ActionRecord, ActionsData } from "../types";

export const getActions = async (): Promise<ActionsData> => {
  const token = await requireAccessToken();
  const client = createCentralClient(token);
  const servers = await getCentralServers(token);
  const settled = await Promise.allSettled(
    servers.map((server) =>
      fetchAllPages(
        client,
        `/v1/edge-servers/${server.id}/actions`,
        actionSchema,
      ),
    ),
  );
  const actions: ActionRecord[] = [];
  const failures: ActionFailure[] = [];
  let denied = 0;
  settled.forEach((outcome, index) => {
    if (outcome.status === "fulfilled") {
      actions.push(...outcome.value);
      return;
    }
    if (
      outcome.reason instanceof CentralError &&
      outcome.reason.status === 403
    ) {
      denied++;
    }
    const { id, name } = servers[index];
    console.error(`[actions server ${id}]`, outcome.reason);
    failures.push({ source: name, message: failureMessage(outcome.reason) });
  });
  if (servers.length > 0 && denied === servers.length) {
    throw new CentralError("Forbidden", 403, "FORBIDDEN");
  }
  return {
    actions,
    servers: servers.map(({ id, name }) => ({ id, name })),
    failures,
  };
};

export const getActionsIfAllowed = () =>
  getActions().catch((error: unknown) => {
    if (error instanceof CentralError && error.status === 403) return null;
    throw error;
  });
