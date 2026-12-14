"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

type CartState = { error?: string; success?: string } | undefined;

async function requireUserId(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login?callbackUrl=/products");
  return session.user.id;
}

function quantityFrom(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number <= 1_000_000 ? number : null;
}

export async function addToCart(_prev: CartState, formData: FormData): Promise<CartState> {
  const userId = await requireUserId();
  const productId = String(formData.get("productId") ?? "");
  const quantity = quantityFrom(formData.get("quantity"));
  if (!productId || quantity === null || quantity < 1) return { error: "Choose a valid quantity." };
  try {
    const result = await prisma.$transaction(async tx => {
      const product = await tx.product.findFirst({
        where: { id: productId, isActive: true, price: { gt: 0 }, vendor: { approved: true } },
        select: { stock: true },
      });
      if (!product || product.stock < 1) return { error: "This product is currently unavailable." };
      const cart = await tx.cart.upsert({ where: { userId }, create: { userId }, update: {} });
      const item = await tx.cartItem.findUnique({ where: { cartId_productId: { cartId: cart.id, productId } } });
      if ((item?.quantity ?? 0) + quantity > product.stock) return { error: "Your cart would exceed the available stock." };
      await tx.cartItem.upsert({
        where: { cartId_productId: { cartId: cart.id, productId } },
        create: { cartId: cart.id, productId, quantity },
        update: { quantity: { increment: quantity } },
      });
      return { success: "Added to your preview cart." };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    revalidatePath("/cart");
    return result;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2034", "P2002"].includes(error.code)) return { error: "Your cart changed. Please try again." };
    throw error;
  }
}

export async function updateCartItemQuantity(formData: FormData) {
  const userId = await requireUserId();
  const itemId = String(formData.get("itemId") ?? "");
  const quantity = quantityFrom(formData.get("quantity"));
  const item = await prisma.cartItem.findFirst({
    where: { id: itemId, cart: { userId } },
    include: { product: { include: { vendor: { select: { approved: true } } } } },
  });
  if (!item) return;
  if (quantity === null) redirect("/cart?error=quantity");
  if (quantity === 0) {
    await prisma.cartItem.deleteMany({ where: { id: itemId, cart: { userId } } });
  } else {
    if (!item.product.isActive || !item.product.vendor.approved || item.product.price <= 0 || quantity > item.product.stock) redirect("/cart?error=stock");
    await prisma.cartItem.updateMany({ where: { id: itemId, cart: { userId }, product: { isActive: true, price: { gt: 0 }, stock: { gte: quantity }, vendor: { approved: true } } }, data: { quantity } });
  }
  revalidatePath("/cart");
  redirect("/cart");
}

export async function removeCartItem(formData: FormData) {
  const userId = await requireUserId();
  const itemId = String(formData.get("itemId") ?? "");
  await prisma.cartItem.deleteMany({ where: { id: itemId, cart: { userId } } });
  revalidatePath("/cart");
  redirect("/cart");
}
