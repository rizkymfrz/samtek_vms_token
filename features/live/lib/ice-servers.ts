const LINK = /<([^>]+)>((?:\s*;\s*[\w-]+="[^"]*")*)/g;
const PARAM = /([\w-]+)="([^"]*)"/g;

export const parseIceServers = (header: string | null): RTCIceServer[] => {
  const servers: RTCIceServer[] = [];
  for (const [, url = "", params = ""] of (header ?? "").matchAll(LINK)) {
    const fields = new Map<string, string>();
    for (const [, name = "", value = ""] of params.matchAll(PARAM))
      fields.set(name, value);
    if (fields.get("rel") !== "ice-server") continue;
    const username = fields.get("username");
    const credential = fields.get("credential");
    servers.push(
      username !== undefined && credential !== undefined
        ? { urls: url, username, credential }
        : { urls: url },
    );
  }
  return servers;
};
