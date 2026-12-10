export type NvrApplyError = {
  code: string;
  field: string | null;
  message: string;
};

export type NvrRecord = {
  id: string;
  edgeServerId: string;
  name: string;
  isEnabled: boolean;
  host: string;
  port: number;
  username: string | null;
  hasPassword: boolean;
  timeZone: string | null;
  maxChannels: number;
  applyStatus: "applied" | "rejected" | null;
  applyError: NvrApplyError | null;
  createdAt: string;
};

export type NvrServerOption = { id: string; name: string };
export type NvrFailure = { source: string; message: string };

export type NvrsData = {
  nvrs: NvrRecord[];
  servers: NvrServerOption[];
  failures: NvrFailure[];
};
