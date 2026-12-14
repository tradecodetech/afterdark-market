"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveManualProduct } from "@/lib/vendors/manual-products";

import { importProductsFromCsv } from "@/lib/vendors/csv-import";
import { syncVendorFromApi } from "@/lib/vendors/sync";
import { ORDER_STATUS, ROLES } from "@/lib/constants";

async function requireVendorId(): Promise<string> {
  const session = await auth();
  if (!session?.user) redirect("/auth/login?callbackUrl=/vendor");
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true, vendorId: true, vendor: { select: { approved: true } } },
  });
  if (!user?.vendorId || !user.vendor?.approved || (user.role !== ROLES.VENDOR && user.role !== ROLES.ADMIN)) redirect("/");
  return user.vendorId;
}

export type ActionState = { error?: string; success?: string } | undefined;

export async function createManualProduct(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const vendorId = await requireVendorId();
  try {
    const result = await saveManualProduct(vendorId, Object.fromEntries(formData), "create");
    revalidatePath("/vendor/products");
    revalidatePath("/admin/products");
    return result;
  } catch {
    return { error: "Unable to save the product. Please retry." };
  }
}

export async function toggleProductActive(formData: FormData) {
  const vendorId = await requireVendorId();
  const productId = formData.get("productId") as string;

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || product.vendorId !== vendorId || (!product.isActive && product.price <= 0)) return;

  await prisma.product.update({
    where: { id: productId },
    data: { isActive: !product.isActive },
  });
  revalidatePath("/vendor/products");
  revalidatePath("/products");
  revalidatePath("/");
}

export async function deleteVendorProduct(formData: FormData) {
  const vendorId = await requireVendorId();
  const productId = formData.get("productId") as string;

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || product.vendorId !== vendorId) return;

  // Archive rather than deleting historical order/cart references.
  await prisma.product.update({ where: { id: productId }, data: { isActive: false } });
  revalidatePath("/vendor/products");
  revalidatePath("/products");
  revalidatePath("/");
}

export async function importCsvAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const vendorId = await requireVendorId();
  const file = formData.get("file") as File | null;
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a CSV file first." };

  if (file.size > 900_000) return { error: "Choose a CSV under 900 KB." };
  const text = await file.text();
  const result = await importProductsFromCsv(vendorId, text);

  revalidatePath("/vendor/products");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");
  if (result.errors.length > 0) {
    return {
      error: `Imported ${result.count}. Errors: ${result.errors.slice(0, 3).join(" ")}`,
    };
  }
  return { success: `Imported ${result.count} products.` };
}

export async function triggerVendorSync(): Promise<ActionState> {
  const vendorId = await requireVendorId();
  const result = await syncVendorFromApi(vendorId);
  revalidatePath("/vendor/products");
  revalidatePath("/vendor/integrations");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");
  return result.success
    ? { success: `Synced ${result.itemsSynced} products.` }
    : { error: result.message };
}

export async function markOrderItemShipped(formData: FormData) {
  const vendorId = await requireVendorId();
  const orderItemId = formData.get("orderItemId") as string;
  const trackingNumber = String(formData.get("trackingNumber") ?? "").trim().slice(0, 200);

  await prisma.orderItem.updateMany({
    where: { id: orderItemId, vendorId, fulfillmentStatus: "UNFULFILLED", order: { status: ORDER_STATUS.PAID } },
    data: {
      fulfillmentStatus: "SHIPPED",
      trackingNumber: trackingNumber || null,
      shippedAt: new Date(),
    },
  });
  revalidatePath("/vendor/orders");
}

