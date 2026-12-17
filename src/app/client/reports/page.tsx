import Link from "next/link";
import { requireClient } from "@/lib/client-account";
import { getClientReport } from "@/lib/client-report";
import {
  INVOICE_STATUS_TONE,
  listUploadedInvoices,
} from "@/lib/uploaded-invoices";
import { Badge, Card, PageHeader } from "@/components/ui";

export default async function ClientReportsPage() {
  const client = await requireClient();
  const [employees, invoices] = await Promise.all([
    getClientReport(client.id),
    listUploadedInvoices(client.id),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Reports" description={client.name} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/client/reports/employees">
          <Card className="h-full transition-colors hover:border-black/30">
            <h2 className="text-sm font-semibold">Employees</h2>
            <p className="mt-1 text-sm text-black/60">
              Date of employment, contract dates and bill rate.
            </p>
            <div className="mt-3">
              <Badge>{employees.filter((e) => e.active).length} active</Badge>
            </div>
          </Card>
        </Link>
        <Link href="/client/reports/invoices">
          <Card className="h-full transition-colors hover:border-black/30">
            <h2 className="text-sm font-semibold">Invoices</h2>
            <p className="mt-1 text-sm text-black/60">
              Your invoices and their payment status.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {invoices.length === 0 && <Badge>No invoices yet</Badge>}
              {(["Overdue", "Unpaid", "Paid"] as const).map((s) => {
                const count = invoices.filter((i) => i.displayStatus === s).length;
                return count > 0 ? (
                  <Badge key={s} tone={INVOICE_STATUS_TONE[s]}>
                    {count} {s.toLowerCase()}
                  </Badge>
                ) : null;
              })}
            </div>
          </Card>
        </Link>
      </div>
    </div>
  );
}
