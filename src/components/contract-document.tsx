import { CuralinkLogo } from "@/components/curalink-logo";
import type { ContractData } from "@/lib/contract";
import {
  buildContractContent,
  SIGNATORY_NAME,
  SIGNATORY_TITLE,
  type Run,
} from "@/lib/contract-content";

/**
 * On-screen / printable contract. The wording lives in
 * lib/contract-content.ts (shared with the emailed PDF, contract-pdf.tsx).
 */

function Runs({ runs }: { runs: Run[] }) {
  return (
    <>
      {runs.map((r, i) =>
        typeof r === "string" ? r : <strong key={i}>{r.bold}</strong>
      )}
    </>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <tr>
      <td className="w-1/3 border border-black/20 bg-black/[0.03] px-3 py-2 align-top font-semibold">
        {label}
      </td>
      <td className="border border-black/20 px-3 py-2 align-top">
        {children}
      </td>
    </tr>
  );
}

export function ContractDocument({ data }: { data: ContractData }) {
  const c = buildContractContent(data);

  return (
    <div className="mx-auto max-w-3xl bg-white p-6 text-sm leading-relaxed text-black sm:p-10 print:max-w-none print:p-0">
      <div className="mb-8 flex items-center justify-center gap-3">
        <CuralinkLogo className="h-10 w-10 text-black/70" />
        <span className="text-lg font-bold">{c.companyName}</span>
      </div>

      <h1 className="mb-6 text-center text-lg font-bold uppercase tracking-wide">
        {c.title}
      </h1>

      {c.intro.map((p, i) => (
        <p key={i} className={i === c.intro.length - 1 ? "mb-6" : "mb-4"}>
          <Runs runs={p.runs} />
        </p>
      ))}

      <h2 className="mb-2 font-bold uppercase">Recitals</h2>
      {c.recitals.map((text, i) => (
        <p key={i} className={i === c.recitals.length - 1 ? "mb-6" : "mb-3"}>
          {text}
        </p>
      ))}

      <h2 className="mb-2 font-bold uppercase">Term Sheet</h2>
      <table className="mb-6 w-full border-collapse text-xs sm:text-sm">
        <tbody>
          {c.termSheet.map(([label, value]) => (
            <Row key={label} label={label}>
              {value}
            </Row>
          ))}
        </tbody>
      </table>
      <p className="mb-8 text-xs italic">{c.termSheetNote}</p>

      <h2 className="mb-2 font-bold uppercase">Agreement</h2>
      <p className="mb-4">{c.agreementIntro}</p>

      {c.clauses.map((clause) => (
        <div key={clause.heading}>
          <p className="mb-2 font-semibold">{clause.heading}</p>
          {clause.paragraphs.map((text, i) => (
            <p key={i} className="mb-3">
              {text}
            </p>
          ))}
        </div>
      ))}

      <p className="mb-10">{c.witness}</p>

      <div className="mb-10 grid grid-cols-1 gap-10 sm:grid-cols-2">
        <div>
          <p className="mb-1 font-semibold">COMPANY:</p>
          <div className="mt-6 flex h-14 items-end">
            {c.signatureUrl && (
              <img
                src={c.signatureUrl}
                alt={`${SIGNATORY_NAME}'s signature`}
                className="h-14 w-auto object-contain"
              />
            )}
          </div>
          <div className="border-t border-black/60 pt-1">
            <p>{SIGNATORY_NAME}</p>
            <p>{SIGNATORY_TITLE}</p>
            <p>{c.companyName}</p>
          </div>
        </div>
        <div>
          <p className="mb-1 font-semibold">INDEPENDENT CONTRACTOR:</p>
          <div className="mt-6 h-14" />
          <div className="border-t border-black/60 pt-1">
            <p>{c.contractorName}</p>
          </div>
        </div>
      </div>

      <div className="break-before-page">
        <h2 className="mb-1 text-center text-xs font-semibold">Annex &ldquo;A&rdquo;</h2>
        <h1 className="mb-6 text-center text-lg font-bold uppercase">
          Statement of Work
        </h1>
        {"custom" in c.sow ? (
          <div className="whitespace-pre-line">{c.sow.custom}</div>
        ) : (
          c.sow.map((section, si, sections) => (
            <div key={section.heading}>
              <p className="mb-2 font-semibold">{section.heading}</p>
              {section.paragraphs.map((p, i) => (
                <p
                  key={i}
                  className={
                    p.indent
                      ? `pl-6 ${section.paragraphs[i + 1]?.indent ? "mb-1" : "mb-4"}`
                      : i === section.paragraphs.length - 1 && si === sections.length - 1
                        ? undefined
                        : "mb-4"
                  }
                >
                  <Runs runs={p.runs} />
                </p>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
