import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { Card, PageHeader } from "@/components/ui";
import { ContractTermsForm } from "@/components/admin/contract-terms-form";
import { createContractAction } from "@/lib/actions/issued-contracts";
import { quarterOf, todayIso } from "@/lib/contract-renewals";

const iso = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : "");

/**
 * Issue a single contract. `?employeeId=` preselects the contractor;
 * `?from=<contractId>` prefills from an existing contract (renewal or
 * amendment) and links the new one to it.
 */
export default async function NewContractPage({
  searchParams,
}: {
  searchParams: Promise<{ employeeId?: string; from?: string }>;
}) {
  await requireUser("ADMIN");
  const sp = await searchParams;

  const [users, clients, from] = await Promise.all([
    prisma.user.findMany({
      where: { active: true, role: { in: ["EMPLOYEE", "MANAGER"] } },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        profile: { select: { salaryUsd: true } },
        assignments: {
          where: { active: true },
          orderBy: { startDate: "desc" },
          take: 1,
          select: { clientId: true },
        },
      },
    }),
    prisma.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    sp.from
      ? prisma.employeeContract.findUnique({
          where: { id: sp.from },
          include: { employee: { select: { name: true } } },
        })
      : null,
  ]);

  const employees = users.map((u) => ({
    id: u.id,
    name: u.name,
    salaryUsd: u.profile?.salaryUsd != null ? Number(u.profile.salaryUsd).toFixed(2) : "",
    clientId: u.assignments[0]?.clientId ?? "",
  }));

  const today = todayIso();
  const quarter = quarterOf(today);
  const employeeId = from?.employeeId ?? sp.employeeId ?? "";
  const emp = employees.find((e) => e.id === employeeId);

  // Amending a signed issued contract keeps its period; renewing an
  // uploaded/older one defaults to this quarter.
  const amending = from?.source === "GENERATED";
  const defaults = {
    employeeId,
    clientId: from?.clientId ?? emp?.clientId ?? "",
    contractStart: amending ? iso(from?.contractStart) : quarter.start,
    contractEnd: amending ? iso(from?.contractEnd) : quarter.end,
    agreementDate: today,
    serviceFeeUsd:
      from?.serviceFeeUsd != null ? Number(from.serviceFeeUsd).toFixed(2) : (emp?.salaryUsd ?? ""),
    sowNotes: from?.sowNotes ?? "",
    contractorAddress: "",
    previousContractId: from?.id ?? "",
  };

  const title = from
    ? `${amending ? "Amend" : "Renew"} contract — ${from.employee.name}`
    : "New contract";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={title}
        description={
          from
            ? "Issues a new contract linked to the previous one. The previous contract is kept as is."
            : "Issues an Independent Contractor Agreement from the standard template, with the fee in USD."
        }
        actions={
          <Link
            href="/admin/contracts"
            className="rounded-md border border-black/15 bg-white px-4 py-2 text-sm font-medium hover:bg-black/5"
          >
            Back
          </Link>
        }
      />
      <Card>
        <ContractTermsForm
          action={createContractAction}
          defaults={defaults}
          clients={clients}
          employees={employees}
          submitLabel="Issue contract"
        />
      </Card>
    </div>
  );
}
