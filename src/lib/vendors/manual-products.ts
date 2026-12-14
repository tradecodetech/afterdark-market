import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify";
import { parseProductInput } from "@/lib/product-input";

type Input = Record<string, unknown>;

// Vendor + SKU is the business identity, not a lossy slug. Existing manual
// products retain their URLs and visibility. New products start hidden.
export async function saveManualProduct(vendorId: string, input: Input, mode: "create" | "import" | "edit", productId?: string) {
  const parsed = parseProductInput(input);
  if ("error" in parsed) return { error: parsed.error };
  const { categorySlug, ...data } = parsed.data;
  const vendor = await prisma.vendor.findUnique({ where: { id: vendorId }, select: { id: true, slug: true } });
  if (!vendor) return { error: "Choose an existing vendor." };
  const category = await prisma.category.findUnique({ where: { slug: categorySlug }, select: { id: true } });
  if (!category) return { error: "Choose an existing category." };
  const fields = { ...data, categoryId: category.id };
  return prisma.$transaction(async tx => {
    const matches = await tx.product.findMany({ where: { vendorId, sku: { equals: data.sku, mode: "insensitive" } }, select: { id: true, source: true } });
    if (mode === "edit") {
      const product = await tx.product.findFirst({ where: { id: productId, vendorId, source: "MANUAL" }, select: { id: true } });
      if (!product || matches.some(match => match.id !== product.id)) return { error: "Product not found or SKU already used by this vendor." };
      await tx.product.update({ where: { id: product.id }, data: fields });
      return { success: "Product updated." };
    }
    if (matches.length > 1 || matches.some(match => match.source !== "MANUAL") || (matches.length && mode === "create")) {
      return { error: "SKU already exists or belongs to an API product. Review it before importing." };
    }
    if (matches.length === 1) {
      await tx.product.update({ where: { id: matches[0].id }, data: fields });
      return { success: "Product updated." };
    }
    await tx.product.create({ data: {
      ...fields, vendorId, slug: `${slugify(vendor.slug + "-" + data.sku)}-${randomUUID()}`, source: "MANUAL", isActive: false,
    } });
    return { success: "Product saved as a hidden draft." };
  }, { isolationLevel: "Serializable" });
}
