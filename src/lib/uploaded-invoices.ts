import "server-only";
import { prisma } from "@/lib/prisma";
import { todayIso } from "@/lib/contract-renewals";

export type InvoiceDisplayStatus = "Paid" | "Unpaid" | "Overdue";

export const INVOICE_STATUS_TONE = {
  Paid: "green",
  Unpaid: "amber",
  Overdue: "red",
} as const;

/** Shared invoices, newest first, without the PDF bytes. */
export async function listUploadedInvoices(clientId?: string) {
  const today = new Date(todayIso());
  const invoices = await prisma.uploadedInvoice.findMany({
    where: { clientId },
    orderBy: [{ invoiceDate: "desc" }, { uploadedAt: "desc" }],
    select: {
      id: true,
      number: true,
      invoiceDate: true,
      dueDate: true,
      amountUsd: true,
      status: true,
      paidDate: true,
      client: { select: { name: true } },
    },
  });
  return invoices.map((i) => {
    const displayStatus: InvoiceDisplayStatus =
      i.status === "PAID"
        ? "Paid"
        : i.dueDate && i.dueDate < today
          ? "Overdue"
          : "Unpaid";
    return { ...i, displayStatus };
  });
}
