import { http } from "@/lib/axios/browser-client";
import type { ContactsData } from "../types";

export const fetchContacts = async () =>
  (await http.get<ContactsData>("/api/contacts")).data;
