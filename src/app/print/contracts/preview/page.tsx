import { requireUser } from "@/lib/dal";
import { getDraftContractData } from "@/lib/contract";
import { ContractDocument } from "@/components/contract-document";
import { PrintButton } from "@/components/print-button";

function parseDate(raw: string | undefined): Date | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Preview of a contract that hasn't been issued yet, built from the query
 * string (the values currently in the issue form). Nothing is saved.
 * Admin only, here and in proxy.ts.
 */
export default async function DraftContractPreviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireUser("ADMIN");
  const sp = await searchParams;

  const start = parseDate(sp.start);
  const fee = sp.fee ? Number(sp.fee.replace(/,/g, "")) : NaN;
  const data =
    sp.employeeId && start
      ? await getDraftContractData({
          employeeId: sp.employeeId,
          clientId: sp.clientId || null,
          start,
          end: parseDate(sp.end),
          agreementDate: parseDate(sp.agreementDate) ?? new Date(),
          serviceFeeUsd: Number.isFinite(fee) && fee > 0 ? fee : null,
          previousContractId: sp.previous || null,
          sowNotes: sp.sowNotes || null,
        })
      : null;

  return (
    <div className="min-h-screen bg-white text-black">
      <div className="flex items-center justify-between gap-4 border-b border-black/10 bg-amber-50 px-6 py-3 print:hidden">
        <span className="text-sm text-amber-900">
          {data
            ? "Preview only — this contract hasn't been issued or saved."
            : "Couldn't build a preview: pick a contractor and a start date."}
        </span>
        {data && <PrintButton />}
      </div>
      {data && <ContractDocument data={data} />}
    </div>
  );
}
