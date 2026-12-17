import "server-only";
import { prisma } from "@/lib/prisma";
import { todayIso } from "@/lib/contract-renewals";

export type ClientReportRow = {
  employeeId: string;
  name: string;
  employmentDate: Date | null;
  contractStart: Date | null;
  contractEnd: Date | null;
  billRateUsd: number | null;
};

/**
 * Active people currently assigned to a client, with their contract dates.
 * Shown to the client itself, so it selects names, dates and the USD bill
 * rate only: never add pay rates, salaries or contact details here.
 *
 * Employment date isn't stored anywhere, so it is the earliest contract or
 * assignment start on record with this client.
 */
export async function getClientReport(
  clientId: string
): Promise<ClientReportRow[]> {
  const today = new Date(todayIso());
  const people = await prisma.user.findMany({
    where: {
      active: true,
      role: { in: ["EMPLOYEE", "MANAGER"] },
      assignments: { some: { clientId, active: true } },
    },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      assignments: {
        orderBy: { startDate: "desc" },
        select: {
          clientId: true,
          startDate: true,
          active: true,
          billRate: true,
        },
      },
      contracts: {
        // An uploaded PDF's client can't always be read, leaving it null.
        where: { OR: [{ clientId }, { clientId: null }] },
        orderBy: [{ contractStart: "desc" }, { uploadedAt: "desc" }],
        select: { clientId: true, contractStart: true, contractEnd: true },
      },
    },
  });

  return people.map((p) => {
    const onlyThisClient = p.assignments.every((a) => a.clientId === clientId);
    const contracts = p.contracts.flatMap((c) =>
      c.contractStart && (c.clientId === clientId || onlyThisClient)
        ? [{ start: c.contractStart, end: c.contractEnd }]
        : []
    );
    // Newest contract that has started; a renewal issued ahead of time only
    // shows once it begins, unless there is nothing earlier.
    const current =
      contracts.find((c) => c.start <= today) ?? contracts.at(-1) ?? null;

    const starts = [
      ...contracts.map((c) => c.start),
      ...p.assignments
        .filter((a) => a.clientId === clientId)
        .map((a) => a.startDate),
    ].sort((a, b) => a.getTime() - b.getTime());

    const assignment = p.assignments.find(
      (a) => a.active && a.clientId === clientId
    );

    return {
      employeeId: p.id,
      name: p.name,
      employmentDate: starts[0] ?? null,
      contractStart: current?.start ?? null,
      contractEnd: current?.end ?? null,
      billRateUsd: assignment ? Number(assignment.billRate) : null,
    };
  });
}
