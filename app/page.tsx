import { Suspense } from "react";
import Link from "next/link";
import { PackageSearch } from "lucide-react";
import {
  getStorefrontCategories,
  getStorefrontProducts,
  parseStorefrontParams,
} from "@/lib/queries/products";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Pagination } from "@/components/storefront/pagination";
import { ProductCard } from "@/components/storefront/product-card";
import { ProductFilters } from "@/components/storefront/product-filters";
import { ProductGridSkeleton } from "@/components/storefront/product-grid-skeleton";
import { cn } from "@/lib/utils";

type HomeSearchParams = Promise<Record<string, string | string[] | undefined>>;

async function StorefrontCatalog({
  searchParams,
}: {
  searchParams: HomeSearchParams;
}) {
  const rawParams = await searchParams;
  const filters = parseStorefrontParams(rawParams);

  const [categories, result] = await Promise.all([
    getStorefrontCategories(),
    getStorefrontProducts(filters),
  ]);

  const totalActiveProducts = categories.reduce(
    (sum, cat) => sum + cat.activeProductCount,
    0
  );

  return (
    <div className="space-y-6">
      <ProductFilters
        categories={categories}
        totalActiveProducts={totalActiveProducts}
      />

      {result.products.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/20 px-6 py-16 text-center">
          <PackageSearch className="size-10 text-muted-foreground" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold">
              ไม่พบสินค้าที่ตรงกับเงื่อนไข
            </h2>
            <p className="text-sm text-muted-foreground">
              ลองเปลี่ยนคำค้นหา หมวดหมู่ หรือช่วงราคาใหม่อีกครั้ง
            </p>
          </div>
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "mt-1"
            )}
          >
            ล้างตัวกรองทั้งหมด
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {result.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <Pagination
            currentPage={result.currentPage}
            totalPages={result.totalPages}
            totalCount={result.totalCount}
            filters={filters}
          />
        </>
      )}
    </div>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: HomeSearchParams;
}) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10">
      <section className="flex flex-col gap-3 border-b pb-8">
        <Badge variant="secondary" className="w-fit tracking-wider uppercase">
          ZEROWEAR Collection
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Minimalist Apparel, Built for Everyday.
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          เลือกชมคอลเลกชันเสื้อผ้าและแอ็กเซสซอรีสไตล์มินิมอล ค้นหา กรองตามหมวดหมู่
          ช่วงราคา และเรียงลำดับได้ทันที
        </p>
      </section>

      <section aria-label="รายการสินค้า">
        <Suspense fallback={<ProductGridSkeleton />}>
          <StorefrontCatalog searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  );
}
