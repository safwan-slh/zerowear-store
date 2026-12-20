import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import type { StorefrontProduct } from "@/lib/queries/products";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: StorefrontProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 5;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-all hover:border-foreground/25 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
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
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
          {product.category.name}
        </span>

        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-foreground transition-colors group-hover:text-foreground/80">
          {product.name}
        </h3>

        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className="text-base font-bold tracking-tight text-foreground">
            {formatPrice(product.price)}
          </span>
          <span className="text-xs text-muted-foreground">
            {isOutOfStock ? "หมดชั่วคราว" : `คงเหลือ ${product.stock}`}
          </span>
        </div>
      </div>
    </Link>
  );
}
