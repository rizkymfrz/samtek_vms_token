export type ChannelKind = "whatsapp" | "telegram" | "email";

export type ContactChannel = {
  id: string;
  contactId: string;
  channel: ChannelKind;
  address: string;
  isActive: boolean;
  verifiedAt: string | null;
};

export type ContactRecord = {
  id: string;
  name: string;
  userId: string | null;
  isActive: boolean;
  channels: ContactChannel[];
  createdAt: string;
};

export type UserOption = { id: string; name: string };
export type ContactFailure = { source: string; message: string };

export type ContactsData = {
  contacts: ContactRecord[];
  users: UserOption[];
  failures: ContactFailure[];
};
