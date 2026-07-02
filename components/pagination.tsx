import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PaginationLabels {
  previous: string;
  next: string;
  first: string;
  last: string;
  pageInfo: string;
}

interface PaginationProps {
  page: number;
  totalPages: number;
  basePath: string;
  searchParams: Record<string, string | undefined>;
  labels: PaginationLabels;
  className?: string;
}

function buildPageUrl(
  basePath: string,
  searchParams: Record<string, string | undefined>,
  page: number,
): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(searchParams)) {
    if (value && key !== "page") {
      params.set(key, value);
    }
  }

  if (page > 1) {
    params.set("page", String(page));
  }

  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function Pagination({
  page,
  totalPages,
  basePath,
  searchParams,
  labels,
  className,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-4 sm:flex-row",
        className,
      )}
    >
      <p className="text-sm text-muted-foreground">
        {labels.pageInfo
          .replace("{page}", String(page))
          .replace("{totalPages}", String(totalPages))}
      </p>
      <div className="flex items-center gap-1">
        <Button variant="outline" size="icon" className="size-8" asChild disabled={page <= 1}>
          <Link
            href={buildPageUrl(basePath, searchParams, 1)}
            aria-disabled={page <= 1}
            tabIndex={page <= 1 ? -1 : undefined}
            className={page <= 1 ? "pointer-events-none opacity-50" : undefined}
          >
            <ChevronsLeft className="size-4" />
            <span className="sr-only">{labels.first}</span>
          </Link>
        </Button>
        <Button variant="outline" size="icon" className="size-8" asChild>
          <Link
            href={buildPageUrl(basePath, searchParams, Math.max(1, page - 1))}
            aria-disabled={page <= 1}
            tabIndex={page <= 1 ? -1 : undefined}
            className={page <= 1 ? "pointer-events-none opacity-50" : undefined}
          >
            <ChevronLeft className="size-4" />
            <span className="sr-only">{labels.previous}</span>
          </Link>
        </Button>
        <Button variant="outline" size="icon" className="size-8" asChild>
          <Link
            href={buildPageUrl(
              basePath,
              searchParams,
              Math.min(totalPages, page + 1),
            )}
            aria-disabled={page >= totalPages}
            tabIndex={page >= totalPages ? -1 : undefined}
            className={
              page >= totalPages ? "pointer-events-none opacity-50" : undefined
            }
          >
            <ChevronRight className="size-4" />
            <span className="sr-only">{labels.next}</span>
          </Link>
        </Button>
        <Button variant="outline" size="icon" className="size-8" asChild>
          <Link
            href={buildPageUrl(basePath, searchParams, totalPages)}
            aria-disabled={page >= totalPages}
            tabIndex={page >= totalPages ? -1 : undefined}
            className={
              page >= totalPages ? "pointer-events-none opacity-50" : undefined
            }
          >
            <ChevronsRight className="size-4" />
            <span className="sr-only">{labels.last}</span>
          </Link>
        </Button>
      </div>
    </div>
  );
}
