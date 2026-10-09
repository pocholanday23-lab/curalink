import { requireUser } from "@/lib/dal";
import { getIssuedContractData } from "@/lib/contract";
import { ContractDocument } from "@/components/contract-document";
import { PrintButton } from "@/components/print-button";

/**
 * Printable issued contracts, one after another with a page break between
 * each — `?ids=a,b,c`. Lives outside /admin so there's no sidebar/top bar
 * (it's also shown in an iframe on the Employees list), but is admin-only
 * both here and in proxy.ts.
 */
export default async function PrintContractsPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  await requireUser("ADMIN");
  const { ids } = await searchParams;
  const idList = (ids ?? "").split(",").map((s) => s.trim()).filter(Boolean);

  const docs = (
    await Promise.all(idList.map((id) => getIssuedContractData(id)))
  ).filter((d) => d != null);

  return (
    <div className="min-h-screen bg-white text-black">
      <div className="flex items-center justify-between gap-4 border-b border-black/10 px-6 py-3 print:hidden">
        <span className="text-sm text-neutral-600">
          {docs.length === 0
            ? "No issued contracts found for this link."
            : `${docs.length} contract${docs.length === 1 ? "" : "s"} — print or save as PDF.`}
        </span>
        {docs.length > 0 && <PrintButton />}
      </div>
      {docs.map((data, i) => (
        <div key={i} className={i > 0 ? "break-before-page" : undefined}>
          <ContractDocument data={data} />
        </div>
      ))}
    </div>
  );
}
