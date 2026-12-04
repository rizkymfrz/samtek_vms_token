import { connection } from "next/server";
import type { ReactNode } from "react";
import { redirectIfUnauthorized } from "@/lib/auth/guard";
import { getContactsIfAllowed } from "../services/get-contacts";
import type { ContactsData } from "../types";

export const ContactsGate = async ({
  render,
}: {
  render: (data: ContactsData) => ReactNode;
}) => {
  await connection();
  const data = await redirectIfUnauthorized(getContactsIfAllowed());
  if (!data) {
    return (
      <p className="p-8 text-center text-xs text-muted-foreground">
        You do not have permission to view contacts.
      </p>
    );
  }
  return render(data);
};
