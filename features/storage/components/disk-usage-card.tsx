import { Card, CardContent } from "@/components/ui/card";
import { LevelBadge } from "@/features/servers/components/level-badge";
import { percentLevel } from "@/features/servers/lib/metric-level";
import { formatBytes } from "@/lib/format-bytes";
import { cn } from "@/lib/utils";
import { diskTotals, type DiskUsage } from "../lib/disk-usage";

export const DiskUsageCard = ({ disks }: { disks: DiskUsage[] }) => {
  const totals = diskTotals(disks);
  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col">
            <span className="text-sm font-medium">External disks</span>
            <span className="text-xs text-muted-foreground">
              {totals.connected} of {disks.length} connected
            </span>
          </div>
          {totals.connected > 0 && (
            <span className="text-sm font-semibold tabular-nums">
              {totals.percent}%
            </span>
          )}
        </div>
        {disks.length === 0 ? (
          <p className="flex min-h-40 flex-1 items-center justify-center rounded border border-dashed text-xs text-muted-foreground">
            No disks.
          </p>
        ) : (
          <ul className="flex flex-1 flex-col gap-4">
            {disks.map((disk) => {
              const level =
                disk.percent === null ? "normal" : percentLevel(disk.percent);
              return (
                <li key={disk.key} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-baseline gap-2">
                      <span className="truncate text-xs font-medium">
                        {disk.name}
                      </span>
                      <span className="truncate font-mono text-xs text-muted-foreground">
                        {disk.place}
                      </span>
                    </span>
                    {level !== "normal" && <LevelBadge level={level} />}
                  </div>
                  {disk.percent === null ? (
                    <>
                      <div className="h-4 bg-muted" />
                      <span className="text-xs text-muted-foreground">
                        Not connected
                      </span>
                    </>
                  ) : (
                    <>
                      <div
                        className="flex h-4 gap-0.5"
                        role="img"
                        aria-label={`${disk.name} is ${disk.percent}% used`}
                      >
                        <div
                          className={cn(
                            level === "critical"
                              ? "bg-destructive"
                              : "bg-chart-3",
                          )}
                          style={{ width: `${disk.percent}%` }}
                        />
                        <div className="flex-1 bg-muted" />
                      </div>
                      <div className="flex justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                        <span>
                          {formatBytes(disk.usedBytes ?? 0)} used ·{" "}
                          {disk.percent}%
                        </span>
                        <span>
                          {formatBytes(disk.freeBytes ?? 0)} free of{" "}
                          {formatBytes(disk.totalBytes ?? 0)}
                        </span>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};
