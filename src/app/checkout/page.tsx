import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { getOrCreateCart } from "@/lib/cart";
import { formatCents } from "@/lib/constants";

export default async function CheckoutPage() {
  const session = await auth();
  if (!session?.user) redirect("/auth/login?callbackUrl=/checkout");
  const cart = await getOrCreateCart(session.user.id);
  if (!cart.items.length) redirect("/cart");
  const items = cart.items.filter(item => item.product.isActive && item.product.vendor.approved && item.quantity > 0 && item.quantity <= item.product.stock && item.product.price > 0);
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  return (
    <div className="min-h-screen bg-[#0c090a] px-4 py-12 text-[#f8f0e7]">
      <section className="mx-auto max-w-2xl border border-[#705946]/60 bg-[#1a1416] p-6 sm:p-10">
        <h1 className="font-serif text-3xl">Checkout coming soon</h1>
        <p className="mt-4 text-sm leading-7 text-[#d6c3b3]">Online payments are temporarily unavailable. We are preparing secure checkout. No order, address or payment details will be collected here.</p>
        <ul className="my-6 divide-y divide-[#705946]/50 border-y border-[#705946]/50">
          {items.map(item => <li key={item.id} className="flex justify-between gap-4 py-3 text-sm"><span>{item.product.title} × {item.quantity}</span><span>{formatCents(item.product.price * item.quantity)}</span></li>)}
        </ul>
        {items.length !== cart.items.length && <p className="mb-4 text-sm text-red-300">Some items are unavailable. Review your cart.</p>}
        <div className="flex items-center justify-between"><span>Preview subtotal</span><span className="text-xl font-medium">{formatCents(subtotal)}</span></div>
        <p className="mt-3 text-xs text-[#d6c3b3]">Shipping, taxes and final pricing will be confirmed when checkout opens.</p>
        <Link href="/cart" className="mt-7 inline-flex bg-[#dfb981] px-6 py-3 text-sm font-semibold text-[#20160e]">Return to cart</Link>
      </section>
    </div>
  );
}
