"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

export type UploadInvoiceState = { error?: string; ok?: string } | undefined;

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15MB

function revalidateInvoices() {
  revalidatePath("/admin/reports/uploaded-invoices");
  revalidatePath("/client/reports", "layout");
}

function parseDate(value: FormDataEntryValue | null): Date | null {
  const d = new Date(String(value || "invalid"));
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function uploadInvoiceAction(
  _prevState: UploadInvoiceState,
  formData: FormData
): Promise<UploadInvoiceState> {
  await requireUser("ADMIN");

  const clientId = String(formData.get("clientId") ?? "");
  const number = String(formData.get("number") ?? "").trim();
  const invoiceDate = parseDate(formData.get("invoiceDate"));
  const amountRaw = String(formData.get("amountUsd") ?? "").trim();
  const amountUsd = Number(amountRaw);
  const file = formData.get("file");

  if (!number || !invoiceDate) {
    return { error: "Invoice number and date are required." };
  }
  if (!amountRaw || !Number.isFinite(amountUsd) || amountUsd < 0) {
    return { error: "Enter a valid amount." };
  }
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose the invoice PDF to upload." };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { error: "That file is too large (15MB max)." };
  }
  const fileData = Buffer.from(await file.arrayBuffer());
  if (fileData.subarray(0, 5).toString("latin1") !== "%PDF-") {
    return { error: "Only PDF files are supported." };
  }

  const client = await prisma.client.findUnique({ where: { id: clientId } });
  if (!client) return { error: "Select a client." };
  const clash = await prisma.uploadedInvoice.findUnique({
    where: { clientId_number: { clientId, number } },
    select: { id: true },
  });
  if (clash) {
    return { error: `Invoice ${number} is already uploaded for ${client.name}.` };
  }

  const paidDate = parseDate(formData.get("paidDate"));

  await prisma.uploadedInvoice.create({
    data: {
      clientId,
      number,
      invoiceDate,
      dueDate: parseDate(formData.get("dueDate")),
      amountUsd,
      // A paid date means paid; blank means still unpaid.
      status: paidDate ? "PAID" : "UNPAID",
      paidDate,
      fileName: file.name || "invoice.pdf",
      fileData,
    },
  });

  revalidateInvoices();
  return { ok: `Invoice ${number} uploaded. ${client.name} can see it now.` };
}

/** Set the date an invoice was paid; clearing the date marks it unpaid. */
export async function setInvoicePaidDateAction(
  id: string,
  formData: FormData
): Promise<void> {
  await requireUser("ADMIN");
  const paidDate = parseDate(formData.get("paidDate"));
  await prisma.uploadedInvoice.update({
    where: { id },
    data: { paidDate, status: paidDate ? "PAID" : "UNPAID" },
  });
  revalidateInvoices();
}

export async function deleteUploadedInvoiceAction(id: string): Promise<void> {
  await requireUser("ADMIN");
  await prisma.uploadedInvoice.deleteMany({ where: { id } });
  revalidateInvoices();
}
