import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export const PageStepper = ({
  page,
  pages,
  onPageChange,
}: {
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
}) => {
  return (
    <>
      <Button
        variant="secondary"
        size="icon"
        aria-label="Previous page"
        disabled={page === 0}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeftIcon />
      </Button>
      <Button
        variant="secondary"
        size="icon"
        aria-label="Next page"
        disabled={page >= pages - 1}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRightIcon />
      </Button>
    </>
  );
};

export const Toolbar = ({
  actions,
  controls,
}: {
  actions?: ReactNode;
  controls?: ReactNode;
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {controls}
      </div>
    </div>
  );
};

export const ListToolbar = ({
  noun,
  page,
  pageSize,
  total,
  isLoading = false,
  onPageChange,
  controls,
  children,
}: {
  noun: string;
  page: number;
  pageSize: number;
  total: number;
  isLoading?: boolean;
  onPageChange: (page: number) => void;
  controls?: ReactNode;
  children?: ReactNode;
}) => {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <Toolbar
      actions={children}
      controls={
        <>
          <span className="mr-2 text-xs text-muted-foreground tabular-nums">
            {isLoading
              ? "Loading…"
              : total === 0
                ? `0 ${noun}`
                : `${page * pageSize + 1}–${Math.min((page + 1) * pageSize, total)} of ${total}`}
          </span>
          <PageStepper page={page} pages={pages} onPageChange={onPageChange} />
          {controls}
        </>
      }
    />
  );
};
