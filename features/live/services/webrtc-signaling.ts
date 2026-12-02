const SIGNALING_TIMEOUT_MS = 20_000;

export const requestAnswer = async (
  baseUrl: string,
  app: string,
  stream: string,
  offer: string,
  signal: AbortSignal,
) => {
  const response = await fetch(
    `${baseUrl}/${encodeURIComponent(app)}/${encodeURIComponent(stream)}/whep`,
    {
      method: "POST",
      headers: { "Content-Type": "application/sdp" },
      body: offer,
      signal: AbortSignal.any([
        signal,
        AbortSignal.timeout(SIGNALING_TIMEOUT_MS),
      ]),
    },
  );
  if (response.status !== 201) throw new Error("stream not available");
  const sdp = await response.text();
  if (!sdp) throw new Error("stream not available");
  return sdp;
};
