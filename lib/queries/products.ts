import "server-only";

import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export const STOREFRONT_PAGE_SIZE = 6;

export type ProductSortOption = "newest" | "price_asc" | "price_desc";

export interface StorefrontFilterParams {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sort: ProductSortOption;
  page: number;
}

export interface StorefrontCategory {
  id: string;
  name: string;
  slug: string;
  activeProductCount: number;
}

export interface StorefrontProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  createdAt: Date;
}

export interface StorefrontProductsResult {
  products: StorefrontProduct[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

type RawSearchParams = Record<string, string | string[] | undefined>;

function readSingleParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function parseOptionalPrice(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return parsed;
}

export function parseStorefrontParams(
  rawParams: RawSearchParams
): StorefrontFilterParams {
  const q = readSingleParam(rawParams.q).trim() || undefined;
  const category = readSingleParam(rawParams.category).trim() || undefined;

  let minPrice = parseOptionalPrice(readSingleParam(rawParams.minPrice));
  let maxPrice = parseOptionalPrice(readSingleParam(rawParams.maxPrice));

  if (
    minPrice !== undefined &&
    maxPrice !== undefined &&
    minPrice > maxPrice
  ) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  const rawSort = readSingleParam(rawParams.sort);
  const sort: ProductSortOption =
    rawSort === "price_asc" || rawSort === "price_desc" ? rawSort : "newest";

  const rawPage = Number.parseInt(readSingleParam(rawParams.page), 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  return { q, category, minPrice, maxPrice, sort, page };
}

function serializeProduct(
  product: Prisma.ProductGetPayload<{
    include: { category: { select: { id: true; name: true; slug: true } } };
  }>
): StorefrontProduct {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description,
    price: Number(product.price),
    stock: product.stock,
    imageUrl: product.imageUrl,
    category: product.category,
    createdAt: product.createdAt,
  };
}

export async function getStorefrontCategories(): Promise<StorefrontCategory[]> {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: {
        select: {
          products: {
            where: { isActive: true },
          },
        },
      },
    },
  });

  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    activeProductCount: category._count.products,
  }));
}

export async function getStorefrontProducts(
  filters: StorefrontFilterParams
): Promise<StorefrontProductsResult> {
  const where: Prisma.ProductWhereInput = {
    isActive: true,
  };

  if (filters.q) {
    where.name = {
      contains: filters.q,
      mode: "insensitive",
    };
  }

  if (filters.category) {
    where.category = {
      slug: filters.category,
    };
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.price = {
      ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
      ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
    };
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput[];
  switch (filters.sort) {
    case "price_asc":
      orderBy = [{ price: "asc" }, { id: "asc" }];
      break;
    case "price_desc":
      orderBy = [{ price: "desc" }, { id: "asc" }];
      break;
    case "newest":
    default:
      orderBy = [{ createdAt: "desc" }, { id: "asc" }];
      break;
  }

  const skip = (filters.page - 1) * STOREFRONT_PAGE_SIZE;

  const [rows, totalCount] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take: STOREFRONT_PAGE_SIZE,
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / STOREFRONT_PAGE_SIZE));

  return {
    products: rows.map(serializeProduct),
    totalCount,
    totalPages,
    currentPage: filters.page,
    pageSize: STOREFRONT_PAGE_SIZE,
  };
}

export async function getStorefrontProductBySlug(
  slug: string
): Promise<StorefrontProduct | null> {
  const product = await prisma.product.findFirst({
    where: {
      slug,
      isActive: true,
    },
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  });

  if (!product) return null;
  return serializeProduct(product);
}

export async function getRelatedProducts(
  categoryId: string,
  excludeProductId: string,
  limit = 4
): Promise<StorefrontProduct[]> {
  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      categoryId,
      id: { not: excludeProductId },
    },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: limit,
    include: {
      category: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  });

  return rows.map(serializeProduct);
}
