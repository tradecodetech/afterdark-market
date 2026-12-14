import { prisma } from "@/lib/prisma";
import { formatCents } from "@/lib/constants";
import { adminToggleProductActive } from "@/lib/actions/admin-actions";
import Badge from "@/components/ui/Badge";
import Link from "next/link";
import { ProductEditor, ProductImport } from "./ProductEditor";
import Card from "@/components/ui/Card";
import { textLinkClass } from "@/components/ui/button-styles";

export default async function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  const params = await searchParams;
  const editId = typeof params.edit === "string" ? params.edit : "";
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const [products, vendors, categories, editing] = await Promise.all([
    prisma.product.findMany({
      where: q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {},
      include: { vendor: { select: { name: true, approved: true } }, category: true },
      orderBy: { createdAt: "desc" }, take: 200,
    }),
    prisma.vendor.findMany({ select: { id: true, name: true, approved: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ select: { name: true, slug: true }, orderBy: { name: "asc" } }),
    editId ? prisma.product.findFirst({ where: { id: editId, source: "MANUAL" }, include: { category: true } }) : null,
  ]);

  return (
    <div>
      <h2 className="font-display text-2xl">Catalog management</h2>
      <p className="mt-2 text-sm text-neutral-500">Add retail inventory to any vendor, review hidden drafts and publish only confirmed products. API-sourced products are managed through their vendor feed.</p>
      <div className="my-6 grid gap-5 lg:grid-cols-2">
        <Card><h3 className="mb-4 font-semibold">{editing ? "Edit product" : "Add a manual product"}</h3>
          {editing && <Link href="/admin/products" className="mb-3 block text-sm underline">Cancel editing</Link>}
          <ProductEditor key={editing?.id ?? "new"} vendors={vendors} categories={categories} product={editing ?? undefined} />
        </Card>
        <Card><h3 className="mb-4 font-semibold">Bulk CSV import</h3><ProductImport vendors={vendors} /></Card>
      </div>
      <form action="/admin/products" className="mb-5 flex flex-wrap items-center gap-3">
        <input type="search" name="q" aria-label="Search title or SKU" placeholder="Search title or SKU" defaultValue={q} className="rounded-md border border-neutral-400 bg-transparent px-3 py-2 text-sm" />
        <button className="rounded-md border border-neutral-400 px-3 py-2 text-sm">Search</button>
        {q && <Link href="/admin/products" className="text-sm underline">Clear</Link>}
      </form>
      <h2 className="text-sm font-semibold">Showing {products.length} products{products.length === 200 ? " (search to narrow)" : ""}</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="text-neutral-500">
            <tr>
              <th className="pb-2">Title</th>
              <th className="pb-2">Vendor</th>
              <th className="pb-2">Category</th>
              <th className="pb-2">Price</th>
              <th className="pb-2">Stock</th>
              <th className="pb-2">Status</th>
              <th className="pb-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {products.map((product) => (
              <tr key={product.id}>
                <td className="py-2 pr-2">{product.title}</td>
                <td className="py-2 pr-2 text-neutral-500">{product.vendor.name}</td>
                <td className="py-2 pr-2 text-neutral-500">{product.category.name}</td>
                <td className="py-2 pr-2">{formatCents(product.price)}</td>
                <td className="py-2 pr-2">{product.stock}</td>
                <td className="py-2 pr-2">
                  <Badge tone={product.isActive && product.vendor.approved ? "success" : "neutral"}>
                    {!product.vendor.approved ? "Vendor suspended" : product.isActive ? "Active" : "Hidden"}
                  </Badge>
                </td>
                <td className="py-2">
                  {product.source === "MANUAL" && <Link href={`/admin/products?edit=${product.id}`} className="mb-1 block text-sm underline">Edit</Link>}
                  <form action={adminToggleProductActive}>
                    <input type="hidden" name="productId" value={product.id} />
                    <button type="submit" disabled={!product.isActive && !product.vendor.approved} className={textLinkClass()}>
                      {product.isActive ? "Hide" : "Publish"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

