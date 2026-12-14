import type { VendorAdapter, VendorProductInput } from "@/lib/vendors/types";
import { VENDOR_FEED_FIELDS } from "@/lib/vendors/types";
import { parseProductInput } from "@/lib/product-input";

export class ApiVendorAdapter implements VendorAdapter {
  async fetchProducts(vendor: { id: string; apiBaseUrl: string | null; apiKey: string | null; fieldMapping: string | null }): Promise<VendorProductInput[]> {
    if (!vendor.apiBaseUrl) throw new Error("Vendor has no feed URL configured.");
    const url = new URL(vendor.apiBaseUrl);
    if (url.username || url.password) throw new Error("Do not include credentials in the feed URL.");
    if (process.env.NODE_ENV === "production") {
      const allowed = (process.env.VENDOR_FEED_HOSTS ?? "").split(",").map(host => host.trim().toLowerCase()).filter(Boolean);
      if (url.protocol !== "https:" || url.port || !allowed.includes(url.hostname.toLowerCase())) {
        throw new Error("Production feeds require an approved HTTPS hostname in VENDOR_FEED_HOSTS.");
      }
    } else if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("Use an HTTP(S) feed URL.");
    }
    const mapping = vendor.fieldMapping ? JSON.parse(vendor.fieldMapping) as Record<string, unknown> : {};
    const res = await fetch(url, {
      headers: vendor.apiKey ? { Authorization: `Bearer ${vendor.apiKey}`, Accept: "application/json" } : { Accept: "application/json" },
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Vendor feed request failed: ${res.status}`);
    const raw: unknown = await res.json();
    if (!Array.isArray(raw) || raw.length > 5000) throw new Error("Expected a JSON product array with up to 5,000 rows.");
    const seen = new Set<string>();
    return raw.map((entry, index) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new Error(`Feed row ${index + 1}: invalid product.`);
      const mapped: Record<string, unknown> = {};
      for (const field of VENDOR_FEED_FIELDS) {
        const source = typeof mapping[field] === "string" ? mapping[field] : field;
        mapped[field] = Object.hasOwn(entry, source) ? entry[source] : undefined;
      }
      const externalId = typeof mapped.externalId === "string" || typeof mapped.externalId === "number" ? String(mapped.externalId).trim() : "";
      if (!externalId || externalId.length > 200 || seen.has(externalId)) throw new Error(`Feed row ${index + 1}: missing, invalid or duplicate external ID.`);
      seen.add(externalId);
      const parsed = parseProductInput(mapped, "cents");
      if ("error" in parsed) throw new Error(`Feed row ${index + 1}: ${parsed.error}`);
      return { ...parsed.data, externalId };
    });
  }
}
