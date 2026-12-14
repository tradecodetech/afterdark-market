import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { ApiVendorAdapter } from "@/lib/vendors/api-adapter";
import { slugify } from "@/lib/slugify";

export async function syncVendorFromApi(vendorId: string) {
  const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
  if (!vendor?.approved || vendor.integrationType !== "API") return { success: false as const, message: "Choose an approved API vendor." };
  const log = await prisma.vendorSyncLog.create({ data: { vendorId, status: "RUNNING" } });
  try {
    const products = await new ApiVendorAdapter().fetchProducts(vendor);
    const categories = await prisma.category.findMany({ select: { id: true, slug: true } });
    const categoryMap = new Map(categories.map(c => [c.slug, c.id]));
    const seenSkus = new Set<string>();
    for (const item of products) {
      if (!categoryMap.has(item.categorySlug)) throw new Error("Unknown category in feed. Map supplier categories before syncing.");
      if (seenSkus.has(item.sku.toLowerCase())) throw new Error("Duplicate SKU in feed. Fix the supplier mapping before syncing.");
      seenSkus.add(item.sku.toLowerCase());
    }
    const count = await prisma.$transaction(async tx => {
      for (const item of products) {
        const existing = await tx.product.findMany({
          where: { vendorId, externalId: item.externalId, source: "API" },
          select: { id: true },
        });
        if (existing.length > 1) throw new Error("Duplicate external IDs in the catalog. Resolve before syncing.");
        const skuConflict = await tx.product.findFirst({
          where: { vendorId, sku: { equals: item.sku, mode: "insensitive" }, ...(existing[0] ? { id: { not: existing[0].id } } : {}) },
          select: { id: true },
        });
        if (skuConflict) throw new Error("Feed SKU conflicts with another listing. Resolve before syncing.");
        const data = { categoryId: categoryMap.get(item.categorySlug)!, title: item.title, description: item.description, price: item.price, sku: item.sku, stock: item.stock, imageUrl: item.imageUrl };
        if (existing[0]) {
          await tx.product.update({ where: { id: existing[0].id }, data });
        } else {
          await tx.product.create({ data: { ...data, vendorId, slug: `${slugify(vendor.slug + "-" + item.externalId)}-${randomUUID()}`, source: "API", externalId: item.externalId, isActive: false } });
        }
      }
      return products.length;
    }, { isolationLevel: "Serializable", timeout: 60000 });
    await prisma.vendorSyncLog.update({ where: { id: log.id }, data: { status: "SUCCESS", itemsSynced: count, finishedAt: new Date() } });
    return { success: true as const, itemsSynced: count };
  } catch (err) {
    // Do not echo credentials, supplier response bodies or database statements.
    const message = err instanceof Error && /^(Vendor feed request failed:|Feed row \d+:|Production feeds require|Expected a JSON|Unknown category in feed|Duplicate SKU in feed|Duplicate external IDs in the catalog|Feed SKU conflicts|Vendor has no feed URL|Do not include credentials)/.test(err.message)
      ? err.message : "Feed sync failed. Check the supplier connection, field mapping and catalog, then retry.";
    await prisma.vendorSyncLog.update({ where: { id: log.id }, data: { status: "ERROR", errorMessage: message, finishedAt: new Date() } });
    return { success: false as const, message };
  }
}
