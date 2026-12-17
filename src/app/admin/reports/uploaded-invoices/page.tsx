import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { setInvoiceStatusAction } from "@/lib/actions/uploaded-invoices";
import {
  INVOICE_STATUS_TONE,
  listUploadedInvoices,
} from "@/lib/uploaded-invoices";
import { formatCurrency, formatDate } from "@/lib/format";
import { DeleteInvoiceButton } from "@/components/admin/delete-invoice-button";
import { UploadInvoiceForm } from "@/components/admin/upload-invoice-form";
import { Badge, Button, Card, PageHeader, Table, Td, Th } from "@/components/ui";

export default async function UploadedInvoicesPage() {
  await requireUser("ADMIN");
  const [clients, invoices] = await Promise.all([
    prisma.client.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    listUploadedInvoices(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Invoices shared with clients"
        description="Each client sees only its own invoices. Employees and managers can't see any. Unpaid invoices show as overdue after their due date."
      />
      <Card>
        <UploadInvoiceForm clients={clients} />
      </Card>
      <Table>
        <thead>
          <tr>
            <Th>Number</Th>
            <Th>Client</Th>
            <Th>Date</Th>
            <Th>Due</Th>
            <Th>Amount (USD)</Th>
            <Th>Status</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {invoices.length === 0 && (
            <tr>
              <Td colSpan={7} className="text-black/50">
                No invoices uploaded yet.
              </Td>
            </tr>
          )}
          {invoices.map((i) => (
            <tr key={i.id} className="border-t border-black/5">
              <Td className="font-medium">{i.number}</Td>
              <Td>{i.client.name}</Td>
              <Td>{formatDate(i.invoiceDate)}</Td>
              <Td>{i.dueDate ? formatDate(i.dueDate) : "—"}</Td>
              <Td>{formatCurrency(i.amountUsd.toString())}</Td>
              <Td>
                <Badge tone={INVOICE_STATUS_TONE[i.displayStatus]}>
                  {i.displayStatus}
                </Badge>
              </Td>
              <Td>
                <div className="flex items-center gap-2">
                  <a
                    href={`/api/invoices/${i.id}/file`}
                    target="_blank"
                    rel="noopener"
                    className="font-medium underline underline-offset-2"
                  >
                    View
                  </a>
                  <form
                    action={setInvoiceStatusAction.bind(
                      null,
                      i.id,
                      i.status === "PAID" ? "UNPAID" : "PAID"
                    )}
                  >
                    <Button
                      type="submit"
                      variant="secondary"
                      className="px-3 py-1 text-xs"
                    >
                      {i.status === "PAID" ? "Mark unpaid" : "Mark paid"}
                    </Button>
                  </form>
                  <DeleteInvoiceButton id={i.id} number={i.number} />
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
