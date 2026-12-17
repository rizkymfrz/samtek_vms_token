import { reasonLabel } from "./quota";
import type { EdgeLicense } from "../types";

export const viewingBlockedMessage = (
  license: EdgeLicense | null | undefined,
  serverName?: string,
) => {
  if (!license || license.trusted) return null;
  const reason = reasonLabel(license.reason).toLowerCase();
  return serverName
    ? `Live view on ${serverName} is blocked because the license is not valid (${reason}).`
    : `Live view is blocked because the license on this edge server is not valid (${reason}).`;
};
