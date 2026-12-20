"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import type {
  ProductSortOption,
  StorefrontCategory,
} from "@/lib/queries/products";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const SORT_OPTIONS: { value: ProductSortOption; label: string }[] = [
  { value: "newest", label: "ใหม่ล่าสุด" },
  { value: "price_asc", label: "ราคา: ต่ำ → สูง" },
  { value: "price_desc", label: "ราคา: สูง → ต่ำ" },
];

interface FilterSearchFormProps {
  initialQ: string;
  initialMinPrice: string;
  initialMaxPrice: string;
  currentSort: ProductSortOption;
  onUpdateParams: (updates: Record<string, string | null>) => void;
}

function FilterSearchForm({
  initialQ,
  initialMinPrice,
  initialMaxPrice,
  currentSort,
  onUpdateParams,
}: FilterSearchFormProps) {
  const [searchInput, setSearchInput] = useState(initialQ);
  const [minPriceInput, setMinPriceInput] = useState(initialMinPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(initialMaxPrice);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onUpdateParams({
      q: searchInput || null,
      minPrice: minPriceInput || null,
      maxPrice: maxPriceInput || null,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 lg:flex-row lg:items-center"
    >
      {/* Search Input */}
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="ค้นหาชื่อสินค้า เช่น Hoodie, Tee, Jacket..."
          aria-label="ค้นหาสินค้าด้วยชื่อ"
          className="h-9 pr-9 pl-9"
        />
        {searchInput ? (
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              onUpdateParams({ q: null });
            }}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
            aria-label="ล้างคำค้นหา"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      {/* Price Range */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5">
          <SlidersHorizontal className="hidden size-4 text-muted-foreground sm:block" />
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={minPriceInput}
            onChange={(e) => setMinPriceInput(e.target.value)}
            placeholder="ราคาต่ำสุด (฿)"
            aria-label="ราคาต่ำสุด"
            className="h-9 w-32 sm:w-36"
          />
          <span className="text-xs text-muted-foreground">–</span>
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={maxPriceInput}
            onChange={(e) => setMaxPriceInput(e.target.value)}
            placeholder="ราคาสูงสุด (฿)"
            aria-label="ราคาสูงสุด"
            className="h-9 w-32 sm:w-36"
          />
        </div>

        <Button type="submit" size="default" className="h-9 px-4">
          ค้นหา
        </Button>
      </div>

      {/* Sort */}
      <div className="flex items-center gap-2 lg:ml-auto">
        <Select
          items={SORT_OPTIONS}
          value={currentSort}
          onValueChange={(value) => {
            if (!value) return;
            onUpdateParams({ sort: value === "newest" ? null : value });
          }}
        >
          <SelectTrigger
            className="h-9 w-full sm:w-44"
            aria-label="เรียงลำดับสินค้า"
          >
            <SelectValue placeholder="เรียงลำดับ" />
          </SelectTrigger>
          <SelectContent align="end">
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </form>
  );
}

interface ProductFiltersProps {
  categories: StorefrontCategory[];
  totalActiveProducts: number;
}

export function ProductFilters({
  categories,
  totalActiveProducts,
}: ProductFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentQ = searchParams.get("q") ?? "";
  const currentCategory = searchParams.get("category") ?? "";
  const currentMinPrice = searchParams.get("minPrice") ?? "";
  const currentMaxPrice = searchParams.get("maxPrice") ?? "";
  const rawSort = searchParams.get("sort");
  const currentSort: ProductSortOption =
    rawSort === "price_asc" || rawSort === "price_desc" ? rawSort : "newest";

  const hasActiveFilters = Boolean(
    currentQ ||
      currentCategory ||
      currentMinPrice ||
      currentMaxPrice ||
      currentSort !== "newest"
  );

  function updateParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());

    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value.trim() === "") {
        next.delete(key);
      } else {
        next.set(key, value.trim());
      }
    }

    // Always reset pagination when filters/search/sort change
    next.delete("page");

    const queryString = next.toString();
    startTransition(() => {
      router.push(queryString ? `/?${queryString}` : "/", { scroll: false });
    });
  }

  function handleClearAll() {
    startTransition(() => {
      router.push("/", { scroll: false });
    });
  }

  const formResetKey = `${currentQ}|${currentMinPrice}|${currentMaxPrice}`;

  return (
    <div
      className={cn(
        "space-y-4 rounded-xl border bg-card p-4 transition-opacity",
        isPending && "opacity-75"
      )}
    >
      <FilterSearchForm
        key={formResetKey}
        initialQ={currentQ}
        initialMinPrice={currentMinPrice}
        initialMaxPrice={currentMaxPrice}
        currentSort={currentSort}
        onUpdateParams={updateParams}
      />

      {/* Row 2: Category Pills & Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="กรองตามหมวดหมู่"
        >
          <Button
            type="button"
            size="sm"
            variant={currentCategory === "" ? "default" : "outline"}
            onClick={() => updateParams({ category: null })}
            className="rounded-full"
          >
            ทั้งหมด ({totalActiveProducts})
          </Button>

          {categories.map((cat) => {
            const isSelected = currentCategory === cat.slug;
            return (
              <Button
                key={cat.id}
                type="button"
                size="sm"
                variant={isSelected ? "default" : "outline"}
                onClick={() =>
                  updateParams({ category: isSelected ? null : cat.slug })
                }
                className="rounded-full"
              >
                {cat.name} ({cat.activeProductCount})
              </Button>
            );
          })}
        </div>

        {hasActiveFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClearAll}
            className="text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3.5" />
            <span>ล้างตัวกรอง</span>
          </Button>
        ) : null}
      </div>
    </div>
  );
}
