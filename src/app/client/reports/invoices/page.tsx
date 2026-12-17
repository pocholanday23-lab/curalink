import { requireClient } from "@/lib/client-account";
import {
  INVOICE_STATUS_TONE,
  listUploadedInvoices,
} from "@/lib/uploaded-invoices";
import { formatCurrency, formatDate } from "@/lib/format";
import { BackLink } from "@/components/back-link";
import { Badge, PageHeader, Table, Td, Th } from "@/components/ui";

export default async function ClientInvoicesPage() {
  const client = await requireClient();
  const invoices = await listUploadedInvoices(client.id);

  return (
    <div>
      <BackLink href="/client/reports" label="Back to Reports" />
      <PageHeader title="Invoices" description={client.name} />
      <Table>
        <thead>
          <tr>
            <Th>Number</Th>
            <Th>Date</Th>
            <Th>Due</Th>
            <Th>Amount (USD)</Th>
            <Th>Status</Th>
            <Th>Paid on</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {invoices.length === 0 && (
            <tr>
              <Td colSpan={7} className="text-black/50">
                No invoices yet.
              </Td>
            </tr>
          )}
          {invoices.map((i) => (
            <tr key={i.id} className="border-t border-black/5">
              <Td className="font-medium">{i.number}</Td>
              <Td>{formatDate(i.invoiceDate)}</Td>
              <Td>{i.dueDate ? formatDate(i.dueDate) : "—"}</Td>
              <Td>{formatCurrency(i.amountUsd.toString())}</Td>
              <Td>
                <Badge tone={INVOICE_STATUS_TONE[i.displayStatus]}>
                  {i.displayStatus}
                </Badge>
              </Td>
              <Td>{i.paidDate ? formatDate(i.paidDate) : "—"}</Td>
              <Td>
                <a
                  href={`/api/invoices/${i.id}/file`}
                  target="_blank"
                  rel="noopener"
                  className="font-medium underline underline-offset-2"
                >
                  View PDF
                </a>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
