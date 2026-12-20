import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import { formatPrice } from "@/lib/format";
import {
  getRelatedProducts,
  getStorefrontProductBySlug,
} from "@/lib/queries/products";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCard } from "@/components/storefront/product-card";
import { cn } from "@/lib/utils";

type ProductPageParams = Promise<{ slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: ProductPageParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getStorefrontProductBySlug(slug);

  if (!product) {
    return {
      title: "ไม่พบสินค้า | ZEROWEAR",
    };
  }

  return {
    title: `${product.name} | ZEROWEAR`,
    description: product.description,
  };
}

async function ProductDetailContent({ params }: { params: ProductPageParams }) {
  const { slug } = await params;
  const product = await getStorefrontProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const relatedProducts = await getRelatedProducts(
    product.category.id,
    product.id,
    3
  );

  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 5;

  return (
    <div className="space-y-14">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground"
      >
        <Link href="/" className="transition-colors hover:text-foreground">
          หน้าร้าน
        </Link>
        <ChevronRight className="size-3.5" />
        <Link
          href={`/?category=${encodeURIComponent(product.category.slug)}`}
          className="transition-colors hover:text-foreground"
        >
          {product.category.name}
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="truncate font-medium text-foreground">
          {product.name}
        </span>
      </nav>

      {/* Main Product Section */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
        {/* Product Image */}
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border bg-muted">
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className={cn(
              "object-cover",
              isOutOfStock && "opacity-70 grayscale-[25%]"
            )}
          />
        </div>

        {/* Product Details */}
        <div className="flex flex-col gap-5">
          <div className="space-y-2.5">
            <Link
              href={`/?category=${encodeURIComponent(product.category.slug)}`}
              className="inline-block"
            >
              <Badge
                variant="secondary"
                className="uppercase tracking-wider transition-opacity hover:opacity-80"
              >
                {product.category.name}
              </Badge>
            </Link>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {product.name}
            </h1>

            <p className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {formatPrice(product.price)}
            </p>
          </div>

          {/* Stock Status */}
          <div className="flex items-center gap-2 text-sm">
            {isOutOfStock ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-destructive">
                <XCircle className="size-4" />
                <span>สินค้าหมดชั่วคราว (คงเหลือ 0 ชิ้น)</span>
              </span>
            ) : isLowStock ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-amber-600 dark:text-amber-400">
                <AlertTriangle className="size-4" />
                <span>สินค้าใกล้หมด — คงเหลือ {product.stock} ชิ้น</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-4" />
                <span>พร้อมจัดส่ง — คงเหลือ {product.stock} ชิ้น</span>
              </span>
            )}
          </div>

          <Separator />

          {/* Description */}
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-foreground">
              รายละเอียดสินค้า
            </h2>
            <p className="leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          </div>

          <Separator />

          {/* Actions (Cart logic wired in Phase 4) */}
          <div className="flex flex-col gap-3 pt-1">
            <Button
              type="button"
              size="lg"
              disabled
              className="h-11 w-full text-sm font-semibold"
              title="ระบบตะกร้าสินค้าจะเปิดใช้งานใน Phase 4"
            >
              <ShoppingBag className="size-4" />
              <span>
                {isOutOfStock
                  ? "สินค้าหมด"
                  : "เพิ่มลงตะกร้า (พร้อมใช้งานใน Phase 4)"}
              </span>
            </Button>

            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-10 w-full"
              )}
            >
              <ArrowLeft className="size-4" />
              <span>กลับไปเลือกซื้อสินค้า</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 ? (
        <section className="space-y-5 border-t pt-10">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-tight">
              สินค้าอื่นในหมวด {product.category.name}
            </h2>
            <Link
              href={`/?category=${encodeURIComponent(product.category.slug)}`}
              className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              ดูทั้งหมด
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.map((related) => (
              <ProductCard key={related.id} product={related} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function ProductDetailSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-4 w-64" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
        <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
        <div className="space-y-4">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: ProductPageParams;
}) {
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<ProductDetailSkeleton />}>
        <ProductDetailContent params={params} />
      </Suspense>
    </div>
  );
}
