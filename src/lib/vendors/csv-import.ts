import { parse } from "csv-parse/sync";
import { saveManualProduct } from "@/lib/vendors/manual-products";

export type CsvImportResult = { count: number; errors: string[] };

export async function importProductsFromCsv(vendorId: string, csvText: string): Promise<CsvImportResult> {
  let rows: Record<string, string>[];
  try {
    rows = parse(csvText, { columns: true, skip_empty_lines: true, trim: true, bom: true, max_record_size: 30000 });
  } catch {
    return { count: 0, errors: ["Invalid CSV. Check the header, commas and quoted fields."] };
  }
  if (!rows.length || rows.length > 1000) return { count: 0, errors: ["Import between 1 and 1,000 products per file."] };
  const required = ["title", "price", "stock", "sku", "categorySlug"];
  if (required.some(field => !Object.hasOwn(rows[0], field))) return { count: 0, errors: ["CSV header must include title, price, stock, sku and categorySlug."] };
  let count = 0;
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const [index, row] of rows.entries()) {
    const sku = (row.sku ?? "").trim().toLowerCase();
    if (seen.has(sku)) { errors.push(`Row ${index + 2}: repeated SKU.`); continue; }
    if (sku) seen.add(sku);
    try {
      const result = await saveManualProduct(vendorId, row, "import");
      if (result.error) errors.push(`Row ${index + 2}: ${result.error}`);
      else count++;
    } catch {
      errors.push(`Row ${index + 2}: could not save. Review and retry this row.`);
    }
  }
  return { count, errors };
}
