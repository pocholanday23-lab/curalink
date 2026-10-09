import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { Badge, Button, Card, PageHeader } from "@/components/ui";
import { ContractDocument } from "@/components/contract-document";
import { ContractTermsForm, SignedCopyForm } from "@/components/admin/contract-terms-form";
import { getIssuedContractData } from "@/lib/contract";
import {
  attachSignedCopyAction,
  deleteIssuedContractAction,
  updateIssuedContractAction,
} from "@/lib/actions/issued-contracts";
import { formatDate, formatDateTime } from "@/lib/format";
import { SendContractButton } from "@/components/admin/send-contract-button";
import { hasRealEmail } from "@/lib/email/invite";

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
const linkBtn =
  "inline-flex items-center rounded-md border border-black/15 bg-white px-4 py-2 text-sm font-medium hover:bg-black/5";

export default async function IssuedContractPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser("ADMIN");
  const { id } = await params;

  const [contract, data, clients] = await Promise.all([
    prisma.employeeContract.findUnique({
      where: { id },
      select: {
        id: true,
        source: true,
        employeeId: true,
        clientId: true,
        contractStart: true,
        contractEnd: true,
        agreementDate: true,
        serviceFeeUsd: true,
        sowNotes: true,
        contractorAddress: true,
        fileSize: true,
        uploadedAt: true,
        sentAt: true,
        employee: { select: { name: true, email: true } },
        previousContract: { select: { id: true, contractStart: true, contractEnd: true } },
        renewals: { select: { id: true, contractStart: true, contractEnd: true } },
      },
    }),
    getIssuedContractData(id),
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!contract || contract.source !== "GENERATED" || !data) notFound();

  const signed = contract.fileSize != null;
  const range = (c: { contractStart: Date | null; contractEnd: Date | null }) =>
    `${c.contractStart ? formatDate(c.contractStart) : "?"} – ${c.contractEnd ? formatDate(c.contractEnd) : "open"}`;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Contract — ${contract.employee.name}`}
        description={`${range(contract)} · issued ${formatDateTime(contract.uploadedAt)}`}
        actions={
          <>
            <Link href="/admin/contracts" className={linkBtn}>
              Back
            </Link>
            <a href={`/print/contracts?ids=${contract.id}`} target="_blank" rel="noopener" className={linkBtn}>
              Print
            </a>
            <a href={`/api/contracts/${contract.id}/pdf`} target="_blank" rel="noopener" className={linkBtn}>
              Download PDF
            </a>
          </>
        }
      />

      <Card>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">Send to contractor</h2>
          {contract.sentAt ? <Badge tone="green">Sent</Badge> : <Badge>Not sent</Badge>}
        </div>
        <SendContractButton
          contractId={contract.id}
          name={contract.employee.name}
          email={hasRealEmail(contract.employee.email) ? contract.employee.email : null}
          sentLabel={contract.sentAt ? formatDateTime(contract.sentAt) : null}
        />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Signed copy</h2>
            {signed ? <Badge tone="green">Signed</Badge> : <Badge tone="amber">Awaiting signature</Badge>}
          </div>
          {signed && (
            <p className="mb-4 text-sm">
              <a
                href={`/api/contracts/${contract.id}/file`}
                target="_blank"
                rel="noopener"
                className="font-medium underline underline-offset-2"
              >
                View signed PDF
              </a>
            </p>
          )}
          <SignedCopyForm action={attachSignedCopyAction.bind(null, contract.id)} replacing={signed} />
        </Card>

        <Card>
          <h2 className="mb-4 text-sm font-semibold">History</h2>
          <ul className="flex flex-col gap-2 text-sm">
            {contract.previousContract ? (
              <li>
                Renews / amends{" "}
                <ContractLink id={contract.previousContract.id} label={range(contract.previousContract)} />
              </li>
            ) : (
              <li className="text-neutral-600">Not linked to an earlier contract.</li>
            )}
            {contract.renewals.map((r) => (
              <li key={r.id}>
                Superseded by <ContractLink id={r.id} label={range(r)} />
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/admin/contracts/new?from=${contract.id}`} className={linkBtn}>
              {signed ? "Create amendment" : "Issue another from this"}
            </Link>
            <form action={deleteIssuedContractAction.bind(null, contract.id)}>
              <Button type="submit" variant="danger">
                Delete
              </Button>
            </form>
          </div>
        </Card>
      </div>

      <Card>
        <h2 className="mb-1 text-sm font-semibold">Terms</h2>
        <p className="mb-4 text-sm text-neutral-600">
          {signed
            ? "Locked — a signed copy is attached. Use Create amendment to change the terms."
            : "Editable until the signed copy is attached."}
        </p>
        <ContractTermsForm
          action={updateIssuedContractAction.bind(null, contract.id)}
          clients={clients}
          submitLabel="Save changes"
          locked={signed ? "A signed copy is attached, so these terms can't be edited." : undefined}
          defaults={{
            employeeId: contract.employeeId,
            clientId: contract.clientId ?? "",
            contractStart: iso(contract.contractStart),
            contractEnd: iso(contract.contractEnd),
            agreementDate: iso(contract.agreementDate),
            serviceFeeUsd: contract.serviceFeeUsd != null ? Number(contract.serviceFeeUsd).toFixed(2) : "",
            sowNotes: contract.sowNotes ?? "",
            contractorAddress: contract.contractorAddress ?? "",
            previousContractId: "",
          }}
        />
      </Card>

      <Card className="bg-white ring-1 ring-black/10">
        <h2 className="mb-4 text-sm font-semibold">Preview</h2>
        <ContractDocument data={data} />
      </Card>
    </div>
  );
}

async function ContractLink({ id, label }: { id: string; label: string }) {
  const c = await prisma.employeeContract.findUnique({ where: { id }, select: { source: true } });
  const href = c?.source === "GENERATED" ? `/admin/contracts/${id}` : `/api/contracts/${id}/file`;
  return (
    <a href={href} className="font-medium underline underline-offset-2">
      {label}
    </a>
  );
}
