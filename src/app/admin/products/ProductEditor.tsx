"use client";

import { useActionState } from "react";
import { adminSaveProduct, adminImportProducts } from "@/lib/actions/admin-actions";
import { fieldClass } from "@/components/ui/field";
import Button from "@/components/ui/Button";

type Vendor = { id: string; name: string; approved: boolean };
type Category = { slug: string; name: string };
type Item = { id: string; vendorId: string; title: string; sku: string; description: string; price: number; stock: number; imageUrl: string; category: { slug: string } };

function VendorSelect({ vendors }: { vendors: Vendor[] }) {
  return <label className="grid gap-1 text-sm">Vendor<select name="vendorId" className={fieldClass()} required defaultValue="">
    <option value="">Select a vendor</option>{vendors.map(v => <option value={v.id} key={v.id}>{v.name}{v.approved ? "" : " (suspended)"}</option>)}
  </select></label>;
}

export function ProductEditor({ vendors, categories, product }: { vendors: Vendor[]; categories: Category[]; product?: Item }) {
  const [state, action, pending] = useActionState(adminSaveProduct, undefined);
  return <form action={action} className="grid gap-3">
    {product ? <><input type="hidden" name="productId" value={product.id} /><input type="hidden" name="vendorId" value={product.vendorId} /></> : <VendorSelect vendors={vendors} />}
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">Title<input name="title" defaultValue={product?.title} required maxLength={200} className={fieldClass()} /></label>
      <label className="grid gap-1 text-sm">SKU<input name="sku" defaultValue={product?.sku} required maxLength={100} className={fieldClass()} /></label>
      <label className="grid gap-1 text-sm">Retail price (USD)<input name="price" type="number" step="0.01" min="0.01" required defaultValue={product ? (product.price / 100).toFixed(2) : undefined} className={fieldClass()} /></label>
      <label className="grid gap-1 text-sm">Stock<input name="stock" type="number" min="0" step="1" required defaultValue={product?.stock ?? 0} className={fieldClass()} /></label>
    </div>
    <label className="grid gap-1 text-sm">Category<select name="categorySlug" required defaultValue={product?.category.slug ?? ""} className={fieldClass()}><option value="">Select a category</option>{categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
    <label className="grid gap-1 text-sm">Description<textarea name="description" rows={3} maxLength={10000} defaultValue={product?.description} className={fieldClass()} /></label>
    <label className="grid gap-1 text-sm">Image URL (HTTPS)<input name="imageUrl" defaultValue={product?.imageUrl} maxLength={2048} className={fieldClass()} placeholder="https://…" /></label>
    {state?.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
    {state?.success && <p role="status" className="text-sm text-green-600">{state.success}</p>}
    <Button type="submit" disabled={pending} className="justify-self-start">{pending ? "Saving…" : product ? "Save changes" : "Save hidden draft"}</Button>
  </form>;
}

export function ProductImport({ vendors }: { vendors: Vendor[] }) {
  const [state, action, pending] = useActionState(adminImportProducts, undefined);
  return <form action={action} className="grid gap-3">
    <VendorSelect vendors={vendors} />
    <p className="text-xs text-neutral-500 break-words">Required columns: title, price, stock, sku, categorySlug. Optional: description, imageUrl. Price is USD dollars; existing manual SKUs are updated. New listings start hidden.</p>
    <a className="text-sm underline" download="pikaboo-products-template.csv" href={"data:text/csv;charset=utf-8," + encodeURIComponent("title,description,price,stock,sku,imageUrl,categorySlug\n")}>Download blank CSV template</a>
    <label className="grid gap-1 text-sm">CSV file<input name="file" type="file" required accept=".csv,text/csv" className="text-sm" /></label>
    {state?.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
    {state?.success && <p role="status" className="text-sm text-green-600">{state.success}</p>}
    <Button type="submit" disabled={pending} className="justify-self-start">{pending ? "Importing…" : "Import products"}</Button>
  </form>;
}
