import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/catalog";
import { formatCents } from "@/lib/constants";
import ProductImage from "@/components/ProductImage";
import AddToCartForm from "@/components/AddToCartForm";

export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  return (
    <div className="min-h-screen bg-[#0c090a] text-[#f8f0e7]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <Link href="/products" className="text-sm text-[#e1b982] underline underline-offset-4">Back to collection</Link>
        <div className="mt-7 grid gap-8 md:grid-cols-2 md:gap-12">
          <div className="relative aspect-square overflow-hidden border border-[#705946]/60 bg-[#21191a]">
            <ProductImage src={product.imageUrl} alt={product.title} sizes="(max-width: 768px) 100vw, 50vw" className="object-contain" priority />
          </div>
          <section className="flex flex-col gap-5">
            <Link href={`/products?category=${encodeURIComponent(product.category.slug)}`} className="text-sm text-[#e1b982]">{product.category.name}</Link>
            <h1 className="font-serif text-3xl leading-tight sm:text-4xl">{product.title}</h1>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-2xl font-medium">{formatCents(product.price)}</span>
              {product.compareAtPrice != null && product.compareAtPrice > product.price && <span className="text-sm text-[#c0afa5] line-through">{formatCents(product.compareAtPrice)}</span>}
            </div>
            <p className="text-sm text-[#d6c3b3]">{product.stock > 0 ? "Listed in stock · Preview only" : "Currently out of stock"} · {product.vendor.name}</p>
            <p className="whitespace-pre-line text-sm leading-7 text-[#e1d4c7]">{product.description || "Product details are coming soon."}</p>
            <div className="border-y border-[#705946]/60 py-5">
              <AddToCartForm productId={product.id} stock={product.stock} />
              <p className="mt-3 text-xs leading-5 text-[#d6c3b3]">No payment or inventory reservation. Checkout is being configured.</p>
            </div>
            <div className="text-sm leading-6 text-[#d6c3b3]">
              <p>Packaging and delivery details will be confirmed before orders open.</p>
              <div className="mt-3 flex flex-wrap gap-4">
                <Link href="/shipping" className="text-[#e1b982] underline">Shipping policy</Link>
                <Link href="/refund-policy" className="text-[#e1b982] underline">Returns & refunds</Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
