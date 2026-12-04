import { getContactList } from "@/features/contacts";
import {
  CentralError,
  createCentralClient,
  failureMessage,
} from "@/lib/api/central-client";
import { listCentralDevices } from "@/lib/api/central-devices";
import { fetchAllPages } from "@/lib/api/central-pages";
import { getCentralServers } from "@/lib/api/edge-registry";
import { requireAccessToken } from "@/lib/auth/session";
import { groupOptionSchema, routeSchema } from "../schemas/route";
import type {
  RecipientOption,
  RouteFailure,
  RouteRecord,
  RoutesData,
} from "../types";

const isForbidden = (reason: unknown) =>
  reason instanceof CentralError && reason.status === 403;

const settle = <T>(source: string, request: Promise<T[]>) =>
  request.then(
    (items) => ({ items, failure: null }),
    (error: unknown): { items: T[]; failure: RouteFailure } => {
      console.error(`[notification-routes ${source}]`, error);
      return { items: [], failure: { source, message: failureMessage(error) } };
    },
  );

export const getRoutes = async (): Promise<RoutesData> => {
  const token = await requireAccessToken();
  const client = createCentralClient(token);
  const servers = await getCentralServers(token);
  const sources = [
    { name: "Platform routes", path: "/v1/notification-routes" },
    ...servers.map((server) => ({
      name: server.name,
      path: `/v1/edge-servers/${server.id}/notification-routes`,
    })),
  ];
  const [outcomes, groups, contacts, deviceResult] = await Promise.all([
    Promise.allSettled(
      sources.map((source) => fetchAllPages(client, source.path, routeSchema)),
    ),
    settle(
      "Groups",
      fetchAllPages(client, "/v1/edge-server-groups", groupOptionSchema),
    ),
    settle("Contacts", getContactList()),
    listCentralDevices(token, servers),
  ]);
  const routes: RouteRecord[] = [];
  const failures: RouteFailure[] = [];
  let denied = 0;
  outcomes.forEach((outcome, index) => {
    if (outcome.status === "fulfilled") {
      routes.push(...outcome.value);
      return;
    }
    if (isForbidden(outcome.reason)) {
      denied++;
      return;
    }
    console.error(
      `[notification-routes ${sources[index].name}]`,
      outcome.reason,
    );
    failures.push({
      source: sources[index].name,
      message: failureMessage(outcome.reason),
    });
  });
  if (denied === sources.length) {
    throw new CentralError("Forbidden", 403, "FORBIDDEN");
  }
  if (groups.failure) failures.push(groups.failure);
  if (contacts.failure) failures.push(contacts.failure);
  for (const failure of deviceResult.failures) {
    failures.push({ source: failure.serverName, message: failure.message });
  }
  const recipients: RecipientOption[] = contacts.items
    .filter((contact) => contact.isActive)
    .flatMap((contact) =>
      contact.channels.map((channel) => ({
        id: channel.id,
        contactName: contact.name,
        channel: channel.channel,
        address: channel.address,
        isActive: channel.isActive,
      })),
    );
  return {
    routes,
    servers: servers.map(({ id, name }) => ({ id, name })),
    groups: groups.items,
    devices: deviceResult.devices.map(({ id, edgeServerId, name }) => ({
      id,
      serverId: edgeServerId,
      name,
    })),
    recipients,
    failures,
  };
};

export const getRoutesIfAllowed = () =>
  getRoutes().catch((error: unknown) => {
    if (isForbidden(error)) return null;
    throw error;
  });
