"use client";
import { KeyRoundIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useFailureToast } from "@/hooks/use-failure-toast";
import { formatDateTime } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import { useLicense } from "../hooks/use-license";
import { useLicenseServers } from "../hooks/use-license-servers";
import { featureLabel, reasonLabel, TERM_LABEL, usageOf } from "../lib/quota";
import type { LicenseServer } from "../services/fetch-license-servers";

const Detail = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col gap-1">
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium">{value}</span>
  </div>
);

const ServerLicense = ({ server }: { server: LicenseServer }) => {
  const { data, isPending, isError } = useLicense(server.id);
  useFailureToast("Failed to load the license", [
    isError ? `The license of ${server.name} could not be loaded.` : null,
  ]);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">{server.name}</span>
        {data && (
          <Badge variant={data.trusted ? "outline" : "destructive"}>
            {reasonLabel(data.reason)}
          </Badge>
        )}
      </div>
      {isPending && <p className="text-muted-foreground">Loading license</p>}
      {data === null && (
        <p className="text-muted-foreground">
          This edge server has not reported its license.
        </p>
      )}
      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Detail
              label="Term"
              value={data.term ? TERM_LABEL[data.term] : "Unknown"}
            />
            <Detail
              label="Last checked"
              value={
                data.lastAttestationAt
                  ? formatDateTime(data.lastAttestationAt)
                  : "Never"
              }
            />
            <Detail
              label="Valid offline until"
              value={
                data.offlineUntil ? formatDateTime(data.offlineUntil) : "None"
              }
            />
          </div>
          {data.features.length > 0 && (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.features.map((feature) => (
                <li key={feature.feature} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span>{featureLabel(feature.feature)}</span>
                    <span className="font-medium tabular-nums">
                      {usageOf(feature)}
                    </span>
                  </div>
                  <Progress
                    value={feature.total === null ? 0 : feature.used}
                    max={Math.max(feature.total ?? 1, 1)}
                    variant="segmented"
                    aria-label={featureLabel(feature.feature)}
                    filledClassName={cn(
                      feature.total !== null &&
                        feature.used >= feature.total &&
                        "data-filled:bg-destructive",
                    )}
                  />
                </li>
              ))}
            </ul>
          )}
          {data.heldDevices.length > 0 && (
            <p className="text-destructive">
              {data.heldDevices.length === 1
                ? "1 camera is held and does not run analytics."
                : `${data.heldDevices.length} cameras are held and do not run analytics.`}
            </p>
          )}
        </>
      )}
    </div>
  );
};

export const LicenseCard = ({ className }: { className?: string }) => {
  const { data: servers, isPending, isError } = useLicenseServers();
  useFailureToast("Failed to load the edge servers", [
    isError ? "The licenses of the edge servers could not be loaded." : null,
  ]);
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRoundIcon className="size-4" />
          License
        </CardTitle>
        <CardDescription>
          The last license each edge server reported
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 text-xs">
        {isPending && (
          <p className="text-muted-foreground">Loading edge servers</p>
        )}
        {servers?.length === 0 && (
          <p className="text-muted-foreground">No edge servers.</p>
        )}
        {servers?.map((server, index) => (
          <div key={server.id} className="contents">
            {index > 0 && <Separator />}
            <ServerLicense server={server} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
};
