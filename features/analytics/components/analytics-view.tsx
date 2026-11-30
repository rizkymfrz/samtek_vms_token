"use client";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { Pager } from "@/components/shared/pager";
import type { AnalyticGroup } from "@/features/analytic-catalog";
import { AnalyticCard } from "./analytic-card";
import { useLiveOverview } from "../hooks/use-live-overview";
import type { AnalyticsOverview } from "../lib/analytics-overview";
import { setOverviewPage } from "../lib/overview-page";

const ROWS = 3;
const COLUMNS = 4;
const PAGE_SIZE = ROWS * COLUMNS;

const parsePage = (value: string | null, pages: number) => {
  const page = Number(value) - 1;
  return Number.isInteger(page) && page >= 0 && page < pages ? page : 0;
};

export const AnalyticsView = ({
  groups,
  initial,
}: {
  groups: AnalyticGroup[];
  initial: AnalyticsOverview;
}) => {
  const overview = useLiveOverview(initial);
  const page = parsePage(
    useSearchParams().get("page"),
    Math.ceil(groups.length / PAGE_SIZE),
  );
  useEffect(() => {
    setOverviewPage(page);
  }, [page]);
  const changePage = (next: number) => {
    window.history.replaceState(
      null,
      "",
      next === 0 ? "/analytics" : `/analytics?page=${next + 1}`,
    );
  };
  const visible = groups.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:min-h-0">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:min-h-0 lg:flex-1 lg:grid-cols-4 lg:grid-rows-3">
        {visible.map((group) => (
          <AnalyticCard
            key={group.slug}
            group={group}
            stats={overview.stats[group.slug]}
          />
        ))}
      </div>
      <Pager
        page={page}
        pageSize={PAGE_SIZE}
        total={groups.length}
        onPageChange={changePage}
      />
    </div>
  );
};
