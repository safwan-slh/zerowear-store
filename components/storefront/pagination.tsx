import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { StorefrontFilterParams } from "@/lib/queries/products";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  filters: StorefrontFilterParams;
}

function buildPageHref(filters: StorefrontFilterParams, page: number): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (filters.minPrice !== undefined)
    params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice !== undefined)
    params.set("maxPrice", String(filters.maxPrice));
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));

  const qs = params.toString();
  return qs ? `/?${qs}` : "/";
}

export function Pagination({
  currentPage,
  totalPages,
  totalCount,
  filters,
}: PaginationProps) {
  if (totalCount === 0) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  const hasPrev = currentPage > 1;
  const hasNext = currentPage < totalPages;

  return (
    <div className="flex flex-col items-center justify-between gap-4 border-t pt-6 sm:flex-row">
      <p className="text-sm text-muted-foreground">
        หน้า <span className="font-medium text-foreground">{currentPage}</span>{" "}
        จาก <span className="font-medium text-foreground">{totalPages}</span>{" "}
        (ทั้งหมด{" "}
        <span className="font-medium text-foreground">{totalCount}</span>{" "}
        รายการ)
      </p>

      {totalPages > 1 ? (
        <nav
          aria-label="Pagination"
          className="flex items-center gap-1.5"
        >
          {hasPrev ? (
            <Link
              href={buildPageHref(filters, currentPage - 1)}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              <ChevronLeft className="size-4" />
              <span>ก่อนหน้า</span>
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "pointer-events-none opacity-45"
              )}
            >
              <ChevronLeft className="size-4" />
              <span>ก่อนหน้า</span>
            </span>
          )}

          <div className="flex items-center gap-1">
            {pages.map((page) => {
              const isActive = page === currentPage;
              return (
                <Link
                  key={page}
                  href={buildPageHref(filters, page)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    buttonVariants({
                      variant: isActive ? "default" : "outline",
                      size: "sm",
                    }),
                    "min-w-8 px-2.5"
                  )}
                >
                  {page}
                </Link>
              );
            })}
          </div>

          {hasNext ? (
            <Link
              href={buildPageHref(filters, currentPage + 1)}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              <span>ถัดไป</span>
              <ChevronRight className="size-4" />
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "pointer-events-none opacity-45"
              )}
            >
              <span>ถัดไป</span>
              <ChevronRight className="size-4" />
            </span>
          )}
        </nav>
      ) : null}
    </div>
  );
}
