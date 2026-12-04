import {
  CentralError,
  createCentralClient,
  failureMessage,
} from "@/lib/api/central-client";
import { fetchAllPages } from "@/lib/api/central-pages";
import { requireAccessToken } from "@/lib/auth/session";
import { contactSchema, userOptionSchema } from "../schemas/contact";
import type { ContactRecord, ContactsData } from "../types";

export const getContactList = async (): Promise<ContactRecord[]> =>
  fetchAllPages(
    createCentralClient(await requireAccessToken()),
    "/v1/contacts",
    contactSchema,
  );

export const getContacts = async (): Promise<ContactsData> => {
  const client = createCentralClient(await requireAccessToken());
  const [contacts, users] = await Promise.all([
    fetchAllPages(client, "/v1/contacts", contactSchema),
    fetchAllPages(client, "/v1/users", userOptionSchema).then(
      (items) => ({ items, failure: null }),
      (error: unknown) => {
        console.error("[contacts users]", error);
        return {
          items: [],
          failure: { source: "Users", message: failureMessage(error) },
        };
      },
    ),
  ]);
  return {
    contacts,
    users: users.items.map(({ id, username }) => ({ id, name: username })),
    failures: users.failure ? [users.failure] : [],
  };
};

export const getContactsIfAllowed = () =>
  getContacts().catch((error: unknown) => {
    if (error instanceof CentralError && error.status === 403) return null;
    throw error;
  });
