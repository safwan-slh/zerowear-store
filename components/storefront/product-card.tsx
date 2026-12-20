import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import type { StorefrontProduct } from "@/lib/queries/products";
import { QuickAddButton } from "@/components/cart/quick-add-button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: StorefrontProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 5;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-all hover:border-foreground/25 hover:shadow-sm">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[4/5] w-full overflow-hidden bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className={cn(
            "object-cover transition-transform duration-500 group-hover:scale-105",
            isOutOfStock && "opacity-65 grayscale-[30%]"
          )}
        />

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {isOutOfStock ? (
            <Badge variant="destructive" className="shadow-xs">
              สินค้าหมด
            </Badge>
          ) : isLowStock ? (
            <Badge
              variant="secondary"
              className="bg-background/90 text-foreground backdrop-blur-xs shadow-xs"
            >
              เหลือ {product.stock} ชิ้น
            </Badge>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            {product.category.name}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {isOutOfStock ? "หมดชั่วคราว" : `คงเหลือ ${product.stock}`}
          </span>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="line-clamp-2 text-sm font-semibold leading-snug text-foreground transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {product.name}
        </Link>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="text-base font-bold tracking-tight text-foreground tabular-nums">
            {formatPrice(product.price)}
          </span>

          <QuickAddButton
            product={{
              productId: product.id,
              slug: product.slug,
              name: product.name,
              price: product.price,
              imageUrl: product.imageUrl,
              stock: product.stock,
              categoryName: product.category.name,
            }}
          />
        </div>
      </div>
    </article>
  );
}
