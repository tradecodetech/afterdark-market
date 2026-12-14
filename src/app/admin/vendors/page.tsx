import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { toggleVendorApproved } from "@/lib/actions/admin-actions";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { textLinkClass } from "@/components/ui/button-styles";
import NewVendorForm from "./NewVendorForm";

export default async function AdminVendorsPage() {
  const vendors = await prisma.vendor.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { products: true } } },
  });

  return (
    <div className="flex flex-col gap-8">
      <Card>
        <h2 className="text-sm font-semibold">Add vendor</h2>
        <p className="mt-2 text-sm text-neutral-500">New vendors stay unapproved until you review their supplier and fulfillment details.</p>
        <div className="mt-3">
          <NewVendorForm />
        </div>
      </Card>

      <div>
        <h2 className="text-sm font-semibold">Vendors ({vendors.length})</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-neutral-500">
              <tr>
                <th className="pb-2">Name</th>
                <th className="pb-2">Integration</th>
                <th className="pb-2">Products</th>
                <th className="pb-2">Status</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {vendors.map((vendor) => (
                <tr key={vendor.id}>
                  <td className="py-2 pr-2">
                    <Link href={`/admin/vendors/${vendor.id}`} className="font-medium hover:text-brand-600 dark:hover:text-brand-400">
                      {vendor.name}
                    </Link>
                  </td>
                  <td className="py-2 pr-2 text-neutral-500">
                    {vendor.integrationType}
                  </td>
                  <td className="py-2 pr-2">{vendor._count.products}</td>
                  <td className="py-2 pr-2">
                    <Badge tone={vendor.approved ? "success" : "danger"}>
                      {vendor.approved ? "Approved" : "Suspended"}
                    </Badge>
                  </td>
                  <td className="flex gap-3 py-2">
                    <Link href={`/admin/vendors/${vendor.id}`} className={textLinkClass()}>
                      Edit
                    </Link>
                    <form action={toggleVendorApproved}>
                      <input type="hidden" name="vendorId" value={vendor.id} />
                      <button type="submit" className={textLinkClass()}>
                        {vendor.approved ? "Suspend" : "Approve"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

