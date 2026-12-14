import Link from "next/link";
import ProductImage from "@/components/ProductImage";
import { formatCents } from "@/lib/constants";

type Props = {
  product: {
    slug: string; title: string; price: number; compareAtPrice: number | null;
    imageUrl: string; category: { name: string }; stock: number;
  };
};

export default function ProductCard({ product }: Props) {
  return (
    <Link href={`/products/${product.slug}`} className="group flex h-full flex-col border border-[#624c3b]/60 bg-[#1a1416] text-[#f8f0e7] transition hover:border-[#e1b982] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e1b982]">
      <div className="relative aspect-square w-full overflow-hidden bg-[#292022]">
        <ProductImage src={product.imageUrl} alt={product.title} sizes="(max-width: 768px) 50vw, 25vw" className="object-contain transition duration-300 group-hover:scale-[1.03]" />
        {product.stock <= 0 && <span className="absolute left-2 top-2 bg-[#100c0e] px-2 py-1 text-xs text-[#f2e3d2]">Out of stock</span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <span className="text-xs text-[#e1b982]">{product.category.name}</span>
        <h3 className="line-clamp-2 text-sm font-medium leading-5 group-hover:underline">{product.title}</h3>
        <div className="mt-auto flex flex-wrap items-baseline gap-2 pt-1">
          <span className="font-medium">{formatCents(product.price)}</span>
          {product.compareAtPrice != null && product.compareAtPrice > product.price && <span className="text-xs text-[#c0afa5] line-through">{formatCents(product.compareAtPrice)}</span>}
        </div>
      </div>
    </Link>
  );
}
