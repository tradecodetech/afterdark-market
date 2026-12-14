export const PRODUCT_PLACEHOLDER = "/placeholders/default.svg";

// Never send arbitrary supplier URLs through the server-side image optimizer.
export function isProductImageUrl(value: string): boolean {
  if (!value || value.length > 2048 || /[\s\\]/.test(value)) return false;
  if (/^\/(?:placeholders|products)\/[a-zA-Z0-9_/-]+\.(?:png|jpe?g|webp|avif|gif|svg)$/i.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function parseProductInput(input: Record<string, unknown>, unit: "dollars" | "cents" = "dollars") {
  const read = (key: string) => typeof input[key] === "string" ? input[key].trim() : "";
  const title = read("title");
  const sku = read("sku");
  const description = read("description");
  const categorySlug = read("categorySlug");
  const imageUrl = read("imageUrl") || PRODUCT_PLACEHOLDER;
  const priceText = String(input.price ?? "").trim();
  const stockText = String(input.stock ?? "").trim();
  const price = unit === "dollars" ? Math.round(Number(priceText) * 100) : Number(priceText);
  const stock = Number(stockText);
  if (!title || title.length > 200 || !sku || sku.length > 100 || !categorySlug || description.length > 10000) {
    return { error: "Enter a title, SKU, and category; keep the title under 200 and description under 10,000 characters." } as const;
  }
  if (!(unit === "dollars" ? /^\d+(?:\.\d{1,2})?$/ : /^\d+$/).test(priceText) || !Number.isSafeInteger(price) || price < 1 || price > 100_000_000) {
    return { error: "Enter a valid positive USD price (up to $1,000,000)." } as const;
  }
  if (!/^\d+$/.test(stockText) || !Number.isSafeInteger(stock) || stock < 0 || stock > 1_000_000) {
    return { error: "Stock must be a whole number from 0 to 1,000,000." } as const;
  }
  if (!isProductImageUrl(imageUrl)) {
    return { error: "Use an HTTPS image URL or a supported local product image path." } as const;
  }
  return { data: { title, sku, description, categorySlug, price, stock, imageUrl } } as const;
}
