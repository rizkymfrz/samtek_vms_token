import { parseIceServers } from "../lib/ice-servers";

const SIGNALING_TIMEOUT_MS = 20_000;
const ICE_SERVERS_TIMEOUT_MS = 3000;
const ICE_SERVERS_TTL_MS = 60_000;

const knownServers = new Map<
  string,
  { at: number; servers: Promise<RTCIceServer[]> }
>();

export class StreamRefusedError extends Error {}

const whepUrl = (baseUrl: string, app: string, stream: string) =>
  `${baseUrl}/${encodeURIComponent(app)}/${encodeURIComponent(stream)}/whep`;

export const requestIceServers = (
  baseUrl: string,
  app: string,
  stream: string,
) => {
  const known = knownServers.get(baseUrl);
  if (known && Date.now() - known.at < ICE_SERVERS_TTL_MS) return known.servers;
  const servers = fetch(whepUrl(baseUrl, app, stream), {
    method: "OPTIONS",
    signal: AbortSignal.timeout(ICE_SERVERS_TIMEOUT_MS),
  })
    .then((response) => {
      if (!response.ok) throw new Error("no ICE servers");
      return parseIceServers(response.headers.get("link"));
    })
    .catch((): RTCIceServer[] => {
      knownServers.delete(baseUrl);
      return [];
    });
  knownServers.set(baseUrl, { at: Date.now(), servers });
  return servers;
};

export const requestAnswer = async (
  baseUrl: string,
  app: string,
  stream: string,
  offer: string,
  signal: AbortSignal,
) => {
  const response = await fetch(whepUrl(baseUrl, app, stream), {
    method: "POST",
    headers: { "Content-Type": "application/sdp" },
    body: offer,
    signal: AbortSignal.any([
      signal,
      AbortSignal.timeout(SIGNALING_TIMEOUT_MS),
    ]),
  });
  if (response.status === 401) throw new StreamRefusedError("stream refused");
  if (response.status !== 201) throw new Error("stream not available");
  const sdp = await response.text();
  if (!sdp) throw new Error("stream not available");
  return sdp;
};
