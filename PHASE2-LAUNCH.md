# Pikaboo — Phase 2 launch handoff

## Scope of this update
The catalog can now support reviewed manual supplier inventory before payment integration. The site is still a catalog preview: checkout and paid community actions remain disabled. No existing catalog or account data is migrated or deleted by these changes. Group-buy and mock SMS verification in production are paused.

## Load a real catalog
1. In Admin → Vendors, create the actual supplier or Velvet Vault fulfillment record. Choose Manual for a CSV or manually managed supplier. Use one vendor for each distinct fulfillment partner. New vendors are unapproved until an admin approves them; their catalog is not public.
2. In Admin → Categories, create any missing categories. Use their exact slugs in import files.
3. In Admin → Products, add/edit a manual product or download the CSV header and import supplier inventory. Import retail USD prices in dollars (not wholesale cost), confirmed stock counts, stable SKUs and approved HTTPS product images. New rows are hidden. An existing manual SKU for this vendor is updated; existing visibility is retained. Review updates to active rows carefully. API SKUs are not overwritten by manual/CSV imports.
4. Review the product data and actual packaging/shipping restrictions. Publish only approved listings. Do not publish demo, fictional or unavailable inventory as real inventory. Hide existing placeholder/demo listings before opening checkout.
5. For direct image URLs, the customer browser loads the image from the supplier; prefer a controlled CDN for privacy and performance. Invalid or unreachable images fall back to the local placeholder.

## Connect dropship suppliers
- Request sample catalog, actual retail/wholesale price fields and currency, SKU/external ID, stock semantics, category mapping, shipping rates/areas, permitted images, return policy, order submission and tracking interface.
- The generic JSON adapter requires **retail USD cents**, actual integer stock, mapped Pikaboo category slugs and a stable unique external ID/SKU. Do not use it unchanged for wholesale dollars, nested payloads, XML or other formats.
- Set VENDOR_FEED_HOSTS in the server environment to exact trusted public HTTPS API hostnames (comma separated), after confirming their ownership and public DNS. There are no wildcards and redirects are refused. API keys belong in secured configuration, not repository files or chat. The existing vendor configuration stores keys in the DB; they are no longer returned to the edit form. Plan secret storage improvements.
- Test a small feed first. A sync validates rows, rejects unmapped categories, and creates hidden drafts. It updates existing API entries and keeps their status. It does not infer that an omitted SKU is discontinued, schedule automatic polling, submit purchase orders, or reserve inventory. Those require supplier-specific work.
- Current vendor fulfillment view shows paid assigned order items with shipping address and supports manual tracking updates. Confirm recipient/contact requirements, shipping/tracking notification, vendor order transmission, stock reservations and returns before live orders.

## Payment readiness (separate integration)
- Confirm with CCBill the approved business scope (physical goods vs memberships/creator payments), subaccount and hosted payment flow, supported transaction model, currency, dynamic pricing settings and notification verification procedure.
- Use a separate test account/database or test environment; never seed production. Store merchant credentials in the deployment platform's private environment settings.
- Build server-priced order creation with verified shipping/tax and stock checks; never send raw payment card fields to Pikaboo. Verify processor notifications server-side (including amount/currency/order association) and handle duplicate deliveries idempotently. A browser success redirect alone must not mark the order paid.
- Test approved/declined/cancelled transactions, duplicate notifications, refund and shipping flows before enabling checkout. Revisit prelaunch copy only after the live integration and approved policies are ready.
- Creator payments and 3D streaming are independent scope. Do not activate them just because physical-product checkout is approved.

## Open issues
- Production age gate is self-attestation, not identity verification. Confirm jurisdiction and processor requirements; consult qualified compliance professionals.
- Mock phone verification was disabled in production; previously demo-verified records need review. Ensure real SMS implementation if required. Check all public demo accounts are disabled and credentials rotated. Consider reset workflow, throttling and strong admin authentication.
- The repository includes a creator banner migration, but earlier local database history had additional applied creator-media/banner migrations. Reconcile the actual staging/production migration table with the tracked history before deployment. Do not run reset or destructive commands.
- Review all checkout-related policies and legal operator details, shipping/returns, restrictions, customer support contact, payment descriptor, data retention and creator moderation practices before transactions.
- Test against a separate populated database and Vercel preview. This review does not certify payment, tax, shipping, regulatory or full security readiness.
