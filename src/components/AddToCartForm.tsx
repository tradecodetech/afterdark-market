"use client";

import { useActionState } from "react";
import Link from "next/link";
import { addToCart } from "@/lib/actions/cart-actions";

export default function AddToCartForm({ productId, stock, compact = false }: { productId: string; stock: number; compact?: boolean }) {
  const [state, action, pending] = useActionState(addToCart, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="productId" value={productId} />
      <div className="flex flex-wrap items-end gap-3">
        {compact ? <input type="hidden" name="quantity" value="1" /> : (
          <label className="flex flex-col gap-2 text-sm">
            Quantity
            <input name="quantity" type="number" defaultValue={1} min={1} max={Math.max(1, stock)} step={1} required disabled={stock <= 0 || pending} className="w-20 border border-[#705946] bg-[#1b1516] px-3 py-3 text-[#f8f0e7]" />
          </label>
        )}
        <button type="submit" disabled={pending || stock <= 0} className="bg-[#dfb981] px-6 py-3 text-sm font-semibold text-[#20160e] transition hover:bg-[#f0d3a3] disabled:cursor-not-allowed disabled:opacity-50">
          {stock <= 0 ? "Out of stock" : pending ? "Adding…" : "Add to preview cart"}
        </button>
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-300">{state.error}</p>}
      {state?.success && <p role="status" className="text-sm text-[#f0d3a3]">{state.success} <Link href="/cart" className="underline">View cart</Link></p>}
    </form>
  );
}
