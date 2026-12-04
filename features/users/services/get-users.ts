import { getContactList } from "@/features/contacts";
import {
  CentralError,
  createCentralClient,
  failureMessage,
} from "@/lib/api/central-client";
import { fetchAllPages } from "@/lib/api/central-pages";
import { requireAccessToken } from "@/lib/auth/session";
import { roleSchema, serverOptionSchema, userSchema } from "../schemas/user";
import type { UserFailure, UsersData } from "../types";

const whatsappNumbers = (
  contacts: Awaited<ReturnType<typeof getContactList>>,
) =>
  Object.fromEntries(
    contacts.flatMap((contact) => {
      const channel = contact.channels.find(
        (entry) => entry.channel === "whatsapp" && entry.isActive,
      );
      return contact.userId && contact.isActive && channel
        ? [[contact.userId, channel.address]]
        : [];
    }),
  );

export const getUsers = async (): Promise<UsersData> => {
  const client = createCentralClient(await requireAccessToken());
  const settle = <T>(source: string, request: Promise<T[]>) =>
    request.then(
      (items) => ({ items, failure: null }),
      (error: unknown): { items: T[]; failure: UserFailure } => {
        console.error(`[users ${source}]`, error);
        return {
          items: [],
          failure: { source, message: failureMessage(error) },
        };
      },
    );
  const [users, roles, servers, contacts] = await Promise.all([
    fetchAllPages(client, "/v1/users", userSchema),
    settle("Roles", fetchAllPages(client, "/v1/roles", roleSchema)),
    settle(
      "Edge servers",
      fetchAllPages(client, "/v1/edge-servers", serverOptionSchema),
    ),
    getContactList().then(
      (items) => ({ items, failure: null }),
      (error: unknown) => {
        if (error instanceof CentralError && error.status === 403) {
          return { items: null, failure: null };
        }
        console.error("[users contacts]", error);
        return {
          items: null,
          failure: { source: "Contacts", message: failureMessage(error) },
        };
      },
    ),
  ]);
  const failures = [roles.failure, servers.failure, contacts.failure].filter(
    (failure) => failure !== null,
  );
  return {
    users,
    roles: roles.items,
    servers: servers.items,
    whatsappByUser: contacts.items && whatsappNumbers(contacts.items),
    failures,
  };
};

export const getUsersIfAllowed = () =>
  getUsers().catch((error: unknown) => {
    if (error instanceof CentralError && error.status === 403) return null;
    throw error;
  });
