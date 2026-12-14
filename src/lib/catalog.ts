import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

const publicCatalog: Prisma.ProductWhereInput = { isActive: true, vendor: { approved: true }, price: { gt: 0 } };

export function getCategories() {
  return prisma.category.findMany({
    where: { parentId: null },
    orderBy: { name: "asc" },
  });
}

export type CatalogSort = "newest" | "price-asc" | "price-desc";
type CatalogOptions = { categorySlug?: string; search?: string; inStock?: boolean; sort?: CatalogSort };

function catalogWhere(options?: CatalogOptions): Prisma.ProductWhereInput {
  const search = options?.search?.trim().slice(0, 100);
  return {
    ...publicCatalog,
    ...(options?.categorySlug ? { category: { OR: [{ slug: options.categorySlug }, { parent: { slug: options.categorySlug } }] } } : {}),
    ...(search ? { OR: [
      { title: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
    ] } : {}),
    ...(options?.inStock ? { stock: { gt: 0 } } : {}),
  };
}

export function getProducts(options?: CatalogOptions & { skip?: number; take?: number }) {
  return prisma.product.findMany({
    where: catalogWhere(options),
    include: { category: true, vendor: { select: { name: true, discreetLabel: true } } },
    orderBy: [
      ...(options?.sort === "price-asc" ? [{ price: "asc" as const }] : options?.sort === "price-desc" ? [{ price: "desc" as const }] : []),
      { createdAt: "desc" }, { id: "asc" },
    ],
    skip: options?.skip,
    take: options?.take ?? 60,
  });
}

export function countProducts(options?: CatalogOptions) {
  return prisma.product.count({ where: catalogWhere(options) });
}

export function getProductBySlug(slug: string) {
  return prisma.product.findFirst({
    where: { slug, ...publicCatalog },
    include: { category: true, vendor: { select: { name: true, discreetLabel: true } } },
  });
}

export function getFeaturedProducts(limit = 8) {
  return getProducts({ take: limit });
}
