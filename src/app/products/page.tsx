import Link from "next/link";
import { getCategories, getProducts, countProducts, type CatalogSort } from "@/lib/catalog";
import ProductCard from "@/components/ProductCard";

const PAGE_SIZE = 24;
const control = "min-w-0 border border-[#705946] bg-[#1b1516] px-3 py-3 text-sm text-[#f8f0e7] focus-visible:outline-2 focus-visible:outline-[#e1b982]";

export default async function ProductsPage({ searchParams }: PageProps<"/products">) {
  const params = await searchParams;
  const categorySlug = typeof params.category === "string" ? params.category : "";
  const search = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const sort: CatalogSort = params.sort === "price-asc" || params.sort === "price-desc" ? params.sort : "newest";
  const inStock = params.stock === "1";
  const requestedPage = typeof params.page === "string" && /^\d+$/.test(params.page) ? Number(params.page) : 1;
  const options = { categorySlug, search, sort, inStock };
  const [categories, count] = await Promise.all([getCategories(), countProducts(options)]);
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const page = Number.isSafeInteger(requestedPage) ? Math.min(pages, Math.max(1, requestedPage)) : 1;
  const products = await getProducts({ ...options, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE });
  const href = (category: string, nextPage = 1) => {
    const query = new URLSearchParams();
    if (category) query.set("category", category);
    if (search) query.set("q", search);
    if (sort !== "newest") query.set("sort", sort);
    if (inStock) query.set("stock", "1");
    if (nextPage > 1) query.set("page", String(nextPage));
    return query.size ? `/products?${query}` : "/products";
  };

  return (
    <div className="min-h-screen bg-[#0c090a] text-[#f8f0e7]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="border-b border-[#705946]/60 pb-8">
          <h1 className="font-serif text-4xl sm:text-5xl">Shop the collection</h1>
          <p className="mt-3 text-sm leading-6 text-[#d6c3b3]">Browse our catalog preview. Online checkout is coming soon; items are not reserved by adding them to a cart.</p>
        </div>
        <form action="/products" className="mt-7 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
          {categorySlug && <input type="hidden" name="category" value={categorySlug} />}
          <label className="flex min-w-0 flex-col gap-2 text-sm">Search products
            <input name="q" defaultValue={search} maxLength={100} type="search" placeholder="Search the collection" className={control} />
          </label>
          <label className="flex flex-col gap-2 text-sm">Sort by
            <select name="sort" defaultValue={sort} className={control}>
              <option value="newest">Newest arrivals</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option>
            </select>
          </label>
          <button type="submit" className="bg-[#dfb981] px-6 py-3 text-sm font-semibold text-[#20160e] hover:bg-[#f0d3a3]">Apply filters</button>
          <label className="flex items-center gap-2 text-sm text-[#d6c3b3]"><input type="checkbox" name="stock" value="1" defaultChecked={inStock} className="accent-[#dfb981]" /> In stock only</label>
        </form>
        <nav aria-label="Product categories" className="mt-7 flex flex-wrap gap-2 border-b border-[#705946]/60 pb-6">
          {[{ slug: "", name: "All products" }, ...categories].map(c => (
            <Link key={c.slug} href={href(c.slug)} aria-current={categorySlug === c.slug ? "page" : undefined} className={`border px-3 py-2 text-sm transition ${categorySlug === c.slug ? "border-[#dfb981] bg-[#dfb981] text-[#20160e]" : "border-[#705946] text-[#e5d5bf] hover:border-[#dfb981]"}`}>{c.name}</Link>
          ))}
        </nav>
        <div className="my-5 flex items-center justify-between gap-3 text-sm text-[#d6c3b3]">
          <p>{count} {count === 1 ? "product" : "products"}{search ? ` matching “${search}”` : ""}</p>
          {(search || categorySlug || sort !== "newest" || inStock) && <Link href="/products" className="text-[#e1b982] underline">Clear filters</Link>}
        </div>
        {products.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{products.map(product => <ProductCard key={product.id} product={product} />)}</div>
        ) : (
          <section className="border border-[#705946]/60 py-16 text-center">
            <h2 className="font-serif text-2xl">No products found</h2>
            <p className="mt-3 text-sm text-[#d6c3b3]">Try another search or browse the full collection.</p>
            <Link href="/products" className="mt-5 inline-block text-[#e1b982] underline">View all products</Link>
          </section>
        )}
        {pages > 1 && <nav aria-label="Catalog pagination" className="mt-10 flex items-center justify-center gap-6 text-sm">
          {page > 1 && <Link href={href(categorySlug, page - 1)} className="text-[#e1b982] underline">Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link href={href(categorySlug, page + 1)} className="text-[#e1b982] underline">Next</Link>}
        </nav>}
      </div>
    </div>
  );
}
