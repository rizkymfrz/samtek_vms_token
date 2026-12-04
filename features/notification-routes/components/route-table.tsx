import {
  ActivityIcon,
  EllipsisIcon,
  FilterIcon,
  RouteIcon,
  TimerIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { alarmKindLabel } from "@/config/display-labels";
import {
  type AnalyticCatalog,
  analyticLabel,
} from "@/features/analytic-catalog";
import { cooldownLabel, scopeLabel, scopeTarget } from "../lib/describe-route";
import type { RouteRecord, RoutesData } from "../types";

const RISK_SUMMARY = {
  low: "Low risk or higher",
  medium: "Medium risk or higher",
  high: "High risk",
} as const;

const filterSummary = (route: RouteRecord, catalog: AnalyticCatalog) => {
  const parts = [
    route.analyticId ? analyticLabel(catalog, route.analyticId) : null,
    route.kind ? alarmKindLabel(route.kind) : null,
    route.minRiskLevel ? RISK_SUMMARY[route.minRiskLevel] : null,
  ].filter((part) => part !== null);
  return parts.length === 0 ? "All alarms" : parts.join(" · ");
};

export const RouteTable = ({
  routes,
  data,
  catalog,
  isToggling,
  onSelect,
  onToggle,
  onDelete,
}: {
  routes: RouteRecord[];
  data: RoutesData;
  catalog: AnalyticCatalog;
  isToggling: boolean;
  onSelect: (route: RouteRecord) => void;
  onToggle: (route: RouteRecord) => void;
  onDelete: (route: RouteRecord) => void;
}) => {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead icon={RouteIcon}>Route</TableHead>
          <TableHead icon={FilterIcon}>Alarms</TableHead>
          <TableHead icon={UsersIcon}>Recipients</TableHead>
          <TableHead icon={TimerIcon}>Cooldown</TableHead>
          <TableHead icon={ActivityIcon}>Active</TableHead>
          <TableHead icon={EllipsisIcon} className="text-right">
            Actions
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {routes.map((route) => {
          const target = scopeTarget(route, data);
          return (
            <TableRow
              key={`${route.scope}-${route.id}`}
              tabIndex={0}
              onClick={() => onSelect(route)}
              onKeyDown={(event) =>
                event.target === event.currentTarget &&
                event.key === "Enter" &&
                onSelect(route)
              }
              className="cursor-pointer outline-none focus-visible:bg-muted"
            >
              <TableCell>
                <div className="flex flex-col">
                  <span className="font-medium">{route.name}</span>
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Badge variant="secondary">{scopeLabel(route)}</Badge>
                    {target}
                  </span>
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {filterSummary(route, catalog)}
              </TableCell>
              <TableCell className="text-muted-foreground tabular-nums">
                {route.targets.length === 0
                  ? "None"
                  : `${route.targets.length} ${route.targets.length === 1 ? "recipient" : "recipients"}`}
              </TableCell>
              <TableCell className="text-muted-foreground tabular-nums">
                {cooldownLabel(route.cooldownSeconds)}
              </TableCell>
              <TableCell onClick={(event) => event.stopPropagation()}>
                <Switch
                  checked={route.isActive}
                  disabled={isToggling}
                  aria-label={`Turn ${route.name} on or off`}
                  onCheckedChange={() => onToggle(route)}
                />
              </TableCell>
              <TableCell onClick={(event) => event.stopPropagation()}>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="destructive"
                    size="icon"
                    aria-label={`Delete ${route.name}`}
                    title={`Delete ${route.name}`}
                    onClick={() => onDelete(route)}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};
