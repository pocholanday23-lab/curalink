import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { Badge, Card, PageHeader, Table, Td, Th } from "@/components/ui";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { SendContractButton } from "@/components/admin/send-contract-button";
import { hasRealEmail } from "@/lib/email/invite";
import { getRenewalCandidates, quarterOf, todayIso } from "@/lib/contract-renewals";
import { IssueContractsForm, type RenewalRow } from "@/components/admin/issue-contracts-form";

export default async function ContractsPage() {
  await requireUser("ADMIN");

  const today = todayIso();
  const quarter = quarterOf(today);

  const [candidates, clients, contracts] = await Promise.all([
    getRenewalCandidates(today),
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.employeeContract.findMany({
      orderBy: [{ uploadedAt: "desc" }],
      select: {
        id: true,
        source: true,
        fileSize: true,
        contractStart: true,
        contractEnd: true,
        serviceFeeUsd: true,
        billRatePhp: true,
        sentAt: true,
        employee: { select: { id: true, name: true, active: true, email: true } },
        client: { select: { name: true } },
      },
    }),
  ]);

  const rows: RenewalRow[] = candidates.map((c) => ({
    employeeId: c.employeeId,
    name: c.name,
    roleLabel: c.role === "MANAGER" ? "Manager" : "",
    lastEndLabel: c.lastContractEnd ? formatDate(c.lastContractEnd) : "No contract on file",
    lastContractId: c.lastContractId ?? "",
    salaryUsd: c.salaryUsd != null ? c.salaryUsd.toFixed(2) : "",
    clientId: c.clientId ?? "",
  }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Contracts"
        description="Issue, renew and amend Independent Contractor Agreements."
        actions={
          <Link
            href="/admin/contracts/new"
            className="inline-flex items-center rounded-md bg-[var(--ahora-chrome)] px-4 py-2 text-sm font-medium text-white hover:bg-[#163d24]"
          >
            New contract
          </Link>
        }
      />

      <Card>
        <h2 className="mb-1 text-sm font-semibold">Due for renewal</h2>
        <p className="mb-4 text-sm text-neutral-600">
          Active staff whose latest contract ended before today. The fee
          defaults to each person&apos;s USD salary and is stated in USD on the
          contract.
        </p>
        <IssueContractsForm
          rows={rows}
          clients={clients}
          defaultStart={quarter.start}
          defaultEnd={quarter.end}
          defaultAgreementDate={today}
        />
      </Card>

      <Card>
        <h2 className="mb-4 text-sm font-semibold">All contracts</h2>
        {contracts.length === 0 ? (
          <p className="text-sm text-neutral-600">No contracts yet.</p>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Contractor</Th>
                <Th>Period</Th>
                <Th>End client</Th>
                <Th>Fee</Th>
                <Th>Status</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {contracts.map((c) => {
                const generated = c.source === "GENERATED";
                const signed = c.fileSize != null;
                const running = c.contractEnd == null || c.contractEnd.toISOString().slice(0, 10) >= today;
                return (
                  <tr key={c.id}>
                    <Td>
                      <span className={c.employee.active ? "font-medium" : "text-neutral-500"}>
                        {c.employee.name}
                      </span>
                    </Td>
                    <Td>
                      {c.contractStart ? formatDate(c.contractStart) : "?"} –{" "}
                      {c.contractEnd ? formatDate(c.contractEnd) : "open"}
                    </Td>
                    <Td>{c.client?.name ?? "—"}</Td>
                    <Td>
                      {c.serviceFeeUsd != null
                        ? formatCurrency(c.serviceFeeUsd.toString())
                        : c.billRatePhp != null
                          ? `₱${Number(c.billRatePhp).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`
                          : "—"}
                    </Td>
                    <Td>
                      <div className="flex gap-1.5">
                        {generated && c.sentAt && !signed && <Badge tone="neutral">Sent</Badge>}
                        {generated && !signed && <Badge tone="amber">Awaiting signature</Badge>}
                        {(signed || !generated) && <Badge tone="green">Signed</Badge>}
                        {!running && <Badge>Ended</Badge>}
                      </div>
                    </Td>
                    <Td className="text-right">
                      {generated ? (
                        <span className="flex items-start justify-end gap-3">
                          <SendContractButton
                            compact
                            contractId={c.id}
                            name={c.employee.name}
                            email={hasRealEmail(c.employee.email) ? c.employee.email : null}
                            sentLabel={c.sentAt ? formatDateTime(c.sentAt) : null}
                          />
                          <Link
                            href={`/admin/contracts/${c.id}`}
                            className="pt-1 text-sm font-medium underline underline-offset-2"
                          >
                            Open
                          </Link>
                        </span>
                      ) : (
                        <span className="flex justify-end gap-3">
                          <a
                            href={`/api/contracts/${c.id}/file`}
                            target="_blank"
                            rel="noopener"
                            className="text-sm font-medium underline underline-offset-2"
                          >
                            PDF
                          </a>
                          <Link
                            href={`/admin/contracts/new?from=${c.id}`}
                            className="text-sm font-medium underline underline-offset-2"
                          >
                            Renew
                          </Link>
                        </span>
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
