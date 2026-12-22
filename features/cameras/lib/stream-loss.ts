export const STREAM_LOSS_GROUP_MIN = 3;

export type LostCamera = {
  id: string;
  name: string;
  serverId: string;
  serverName: string;
};

export type LossNotice =
  | { kind: "camera"; id: string; camera: LostCamera }
  | {
      kind: "group";
      id: string;
      serverName: string;
      cameras: LostCamera[];
    };

export const newlyLost = (
  previous: ReadonlySet<string>,
  current: ReadonlyMap<string, LostCamera>,
): LostCamera[] => [...current.values()].filter((c) => !previous.has(c.id));

export const lossNotices = (cameras: LostCamera[]): LossNotice[] => {
  const byServer = new Map<string, LostCamera[]>();
  for (const camera of cameras) {
    byServer.set(camera.serverId, [
      ...(byServer.get(camera.serverId) ?? []),
      camera,
    ]);
  }
  return [...byServer].flatMap(([serverId, list]): LossNotice[] =>
    list.length >= STREAM_LOSS_GROUP_MIN
      ? [
          {
            kind: "group" as const,
            id: `stream-loss-group-${serverId}`,
            serverName: list[0].serverName,
            cameras: list,
          },
        ]
      : list.map((camera) => ({
          kind: "camera" as const,
          id: `stream-loss-${camera.id}`,
          camera,
        })),
  );
};

export const noticeText = (notice: LossNotice) =>
  notice.kind === "camera"
    ? {
        title: "Camera stream lost",
        description: `${notice.camera.name} on ${notice.camera.serverName} has no stream.`,
      }
    : {
        title: "Several camera streams lost",
        description: `${notice.cameras.length} cameras on ${notice.serverName} have no stream.`,
      };
