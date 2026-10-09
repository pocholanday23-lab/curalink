"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import type { ContractActionState } from "@/lib/actions/contracts";
import { getIssuedContractData } from "@/lib/contract";
import { getCompanySettings } from "@/lib/company";
import { renderContractPdf } from "@/components/contract-pdf";
import { emailConfigured, emailFrom, sendEmail } from "@/lib/email/send";
import { hasRealEmail } from "@/lib/email/invite";
import { issuedContractEmail } from "@/lib/email/templates";

/**
 * Contracts issued from the app's own template (EmployeeContract.source
 * GENERATED). ADMIN only, like every contract action.
 */

export type IssueContractsState =
  | { error?: string; ok?: string; issuedIds?: string[] }
  | undefined;

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15MB, same cap as uploads
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function str(formData: FormData, key: string): string | null {
  const v = formData.get(key);
  const s = v == null ? "" : String(v).trim();
  return s || null;
}

function parseIsoDate(raw: string | null): Date | null {
  if (!raw || !ISO_DATE.test(raw)) return null;
  const d = new Date(raw); // date-only ISO parses as UTC midnight, matching @db.Date
  return Number.isNaN(d.getTime()) ? null : d;
}

function parseFee(raw: string | null): number | null {
  if (!raw) return null;
  const n = Number(raw.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

type Period = { start: Date; end: Date; agreementDate: Date };

function readPeriod(formData: FormData): Period | { error: string } {
  const start = parseIsoDate(str(formData, "contractStart"));
  const end = parseIsoDate(str(formData, "contractEnd"));
  const agreementDate = parseIsoDate(str(formData, "agreementDate"));
  if (!start || !end) return { error: "Enter both a start and an end date." };
  if (end < start) return { error: "The end date is before the start date." };
  if (!agreementDate) return { error: "Enter the agreement date." };
  return { start, end, agreementDate };
}

function generatedFileName(name: string, start: Date, end: Date): string {
  const safe = name
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "_")
    .replace(/^_|_$/g, "");
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return `ICA_${safe}_${iso(start)}_to_${iso(end)}.pdf`;
}

function revalidateContractPages(employeeId: string, contractId?: string) {
  revalidatePath("/admin/contracts");
  if (contractId) revalidatePath(`/admin/contracts/${contractId}`);
  revalidatePath(`/admin/employees/${employeeId}/edit`);
  revalidatePath("/admin/employees");
  revalidatePath("/admin/settings");
}

/** Row data for a new GENERATED contract, snapshotting the contractor's details. */
async function newContractRow(args: {
  employeeId: string;
  clientId: string | null;
  period: Period;
  serviceFeeUsd: number;
  sowNotes: string | null;
  previousContractId: string | null;
  issuedById: string;
}) {
  const employee = await prisma.user.findUnique({
    where: { id: args.employeeId },
    include: { profile: { select: { homeAddress: true } } },
  });
  if (!employee) return null;
  return {
    employeeId: employee.id,
    source: "GENERATED" as const,
    clientId: args.clientId,
    contractStart: args.period.start,
    contractEnd: args.period.end,
    agreementDate: args.period.agreementDate,
    serviceFeeUsd: args.serviceFeeUsd,
    contractorName: employee.name,
    contractorAddress: employee.profile?.homeAddress ?? null,
    sowNotes: args.sowNotes,
    previousContractId: args.previousContractId,
    fileName: generatedFileName(employee.name, args.period.start, args.period.end),
    fileType: null,
    uploadedById: args.issuedById,
  };
}

/**
 * Bulk-issue contracts for one period. Expects repeated `employeeId` fields
 * (the ticked rows), per-row `fee:<id>`, `client:<id>` and optional
 * `previous:<id>`, and shared contractStart/contractEnd/agreementDate.
 */
export async function issueContractsAction(
  _prev: IssueContractsState,
  formData: FormData
): Promise<IssueContractsState> {
  const admin = await requireUser("ADMIN");

  const period = readPeriod(formData);
  if ("error" in period) return { error: period.error };

  const employeeIds = [...new Set(formData.getAll("employeeId").map(String))];
  if (employeeIds.length === 0) return { error: "Tick at least one person." };

  const rows = [];
  for (const employeeId of employeeIds) {
    const employee = await prisma.user.findUnique({
      where: { id: employeeId },
      select: { name: true },
    });
    if (!employee) return { error: "One of the selected people no longer exists." };
    const fee = parseFee(str(formData, `fee:${employeeId}`));
    if (!fee) return { error: `Enter a USD service fee for ${employee.name}.` };

    // Carry a custom Statement of Work forward from the contract being renewed.
    const previousContractId = str(formData, `previous:${employeeId}`);
    const previous = previousContractId
      ? await prisma.employeeContract.findFirst({
          where: { id: previousContractId, employeeId },
          select: { id: true, sowNotes: true },
        })
      : null;

    const row = await newContractRow({
      employeeId,
      clientId: str(formData, `client:${employeeId}`),
      period,
      serviceFeeUsd: fee,
      sowNotes: previous?.sowNotes ?? null,
      previousContractId: previous?.id ?? null,
      issuedById: admin.id,
    });
    if (row) rows.push(row);
  }

  const created = await prisma.$transaction(
    rows.map((data) =>
      prisma.employeeContract.create({
        data,
        select: { id: true, employeeId: true },
      })
    )
  );
  for (const c of created) revalidateContractPages(c.employeeId, c.id);

  return {
    ok: `Issued ${created.length} contract${created.length === 1 ? "" : "s"}.`,
    issuedIds: created.map((c) => c.id),
  };
}

/** Issue one contract — new, a renewal, or an amendment of a signed one. */
export async function createContractAction(
  _prev: ContractActionState,
  formData: FormData
): Promise<ContractActionState> {
  const admin = await requireUser("ADMIN");

  const employeeId = str(formData, "employeeId");
  if (!employeeId) return { error: "Choose who the contract is for." };
  const period = readPeriod(formData);
  if ("error" in period) return { error: period.error };
  const fee = parseFee(str(formData, "serviceFeeUsd"));
  if (!fee) return { error: "Enter the monthly service fee in USD." };

  const previousContractId = str(formData, "previousContractId");
  const previous = previousContractId
    ? await prisma.employeeContract.findFirst({
        where: { id: previousContractId, employeeId },
        select: { id: true },
      })
    : null;

  const row = await newContractRow({
    employeeId,
    clientId: str(formData, "clientId"),
    period,
    serviceFeeUsd: fee,
    sowNotes: str(formData, "sowNotes"),
    previousContractId: previous?.id ?? null,
    issuedById: admin.id,
  });
  if (!row) return { error: "Employee not found." };

  const created = await prisma.employeeContract.create({
    data: row,
    select: { id: true },
  });
  revalidateContractPages(employeeId, created.id);
  redirect(`/admin/contracts/${created.id}`);
}

/**
 * Amend an issued contract's terms in place. Only allowed until a signed
 * copy is attached — after that, issue an amendment (a new contract linked
 * to this one) so the signed terms stay on record.
 */
export async function updateIssuedContractAction(
  contractId: string,
  _prev: ContractActionState,
  formData: FormData
): Promise<ContractActionState> {
  await requireUser("ADMIN");

  const contract = await prisma.employeeContract.findUnique({
    where: { id: contractId },
    select: {
      employeeId: true,
      source: true,
      fileSize: true,
      employee: { select: { name: true } },
    },
  });
  if (!contract || contract.source !== "GENERATED") {
    return { error: "Contract not found." };
  }
  if (contract.fileSize != null) {
    return {
      error:
        "A signed copy is already attached. Create an amendment instead so the signed terms stay on record.",
    };
  }

  const period = readPeriod(formData);
  if ("error" in period) return { error: period.error };
  const fee = parseFee(str(formData, "serviceFeeUsd"));
  if (!fee) return { error: "Enter the monthly service fee in USD." };

  await prisma.employeeContract.update({
    where: { id: contractId },
    data: {
      clientId: str(formData, "clientId"),
      contractStart: period.start,
      contractEnd: period.end,
      agreementDate: period.agreementDate,
      serviceFeeUsd: fee,
      sowNotes: str(formData, "sowNotes"),
      contractorAddress: str(formData, "contractorAddress"),
      fileName: generatedFileName(contract.employee.name, period.start, period.end),
    },
  });

  revalidateContractPages(contract.employeeId, contractId);
  return { ok: "Contract updated." };
}

/** Attach the signed (scanned) copy of an issued contract. */
export async function attachSignedCopyAction(
  contractId: string,
  _prev: ContractActionState,
  formData: FormData
): Promise<ContractActionState> {
  await requireUser("ADMIN");

  const contract = await prisma.employeeContract.findUnique({
    where: { id: contractId },
    select: { employeeId: true, source: true },
  });
  if (!contract || contract.source !== "GENERATED") {
    return { error: "Contract not found." };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a PDF file to upload." };
  }
  if (file.type && file.type !== "application/pdf") {
    return { error: "Only PDF files are supported." };
  }
  if (file.size > MAX_FILE_BYTES) {
    return { error: "That file is too large (15MB max)." };
  }

  await prisma.employeeContract.update({
    where: { id: contractId },
    data: {
      fileType: "application/pdf",
      fileSize: file.size,
      fileData: Buffer.from(await file.arrayBuffer()),
    },
  });

  revalidateContractPages(contract.employeeId, contractId);
  return { ok: "Signed copy attached." };
}

/**
 * Email an issued contract to the contractor's registered email address,
 * as a PDF attachment. Logged in EmailLog (kind CONTRACT) either way.
 */
export async function sendContractAction(
  contractId: string,
  _prev: ContractActionState
): Promise<ContractActionState> {
  const admin = await requireUser("ADMIN");
  if (!emailConfigured()) {
    return {
      error:
        "Email is not configured on the server. Add SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS to the environment.",
    };
  }

  const contract = await prisma.employeeContract.findUnique({
    where: { id: contractId },
    select: {
      id: true,
      source: true,
      employeeId: true,
      fileName: true,
      contractStart: true,
      contractEnd: true,
      employee: { select: { id: true, name: true, email: true } },
    },
  });
  if (!contract || contract.source !== "GENERATED") {
    return { error: "Contract not found." };
  }
  const { employee } = contract;
  if (!hasRealEmail(employee.email)) {
    return {
      error: `${employee.name} has no registered email address. Add one on their profile first.`,
    };
  }

  const data = await getIssuedContractData(contract.id);
  if (!data) return { error: "This contract is missing its start date." };

  const company = await getCompanySettings();
  const fmt = (d: Date) =>
    new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(d);
  const periodLabel = contract.contractEnd
    ? `${fmt(data.engagementStart)} – ${fmt(contract.contractEnd)}`
    : `from ${fmt(data.engagementStart)}`;
  const replyToEmail = emailFrom().match(/<([^>]+)>/)?.[1] ?? emailFrom();
  const mail = issuedContractEmail({
    companyName: company.name,
    recipientName: employee.name,
    periodLabel,
    replyToEmail,
  });

  let status = "SENT";
  let error: string | undefined;
  try {
    const pdf = await renderContractPdf(data);
    await sendEmail({
      to: employee.email,
      replyTo: replyToEmail,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      attachments: [{ filename: contract.fileName, content: pdf, contentType: "application/pdf" }],
    });
  } catch (err) {
    status = "FAILED";
    error = err instanceof Error ? err.message : String(err);
    console.error("[contract-email] failed:", err);
  }

  await prisma.emailLog.create({
    data: {
      kind: "CONTRACT",
      recipientId: employee.id,
      recipientEmail: employee.email,
      subject: mail.subject,
      status,
      error,
      sentById: admin.id,
      meta: { contractId: contract.id },
    },
  });

  if (status !== "SENT") {
    revalidatePath("/admin/settings");
    return { error: `Couldn't send the contract: ${error}` };
  }

  await prisma.employeeContract.update({
    where: { id: contract.id },
    data: { sentAt: new Date() },
  });
  revalidateContractPages(contract.employeeId, contract.id);
  return { ok: `Contract sent to ${employee.email} as a PDF.` };
}

/** Delete an issued contract and go back to the contracts list. */
export async function deleteIssuedContractAction(contractId: string): Promise<void> {
  await requireUser("ADMIN");
  const contract = await prisma.employeeContract.findUnique({
    where: { id: contractId },
    select: { employeeId: true },
  });
  if (contract) {
    await prisma.employeeContract.delete({ where: { id: contractId } });
    revalidateContractPages(contract.employeeId);
  }
  redirect("/admin/contracts");
}
