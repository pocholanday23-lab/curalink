import "server-only";
import { prisma } from "@/lib/prisma";
import { APP_TIME_ZONE } from "@/lib/format";

/** Today's calendar date in Manila as YYYY-MM-DD. */
export function todayIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: APP_TIME_ZONE,
  }).format(new Date());
}

/** First and last day (YYYY-MM-DD) of the calendar quarter containing `iso`. */
export function quarterOf(iso: string): { start: string; end: string } {
  const [y, m] = iso.split("-").map(Number);
  const firstMonth = Math.floor((m - 1) / 3) * 3 + 1;
  const lastMonth = firstMonth + 2;
  const lastDay = new Date(Date.UTC(y, lastMonth, 0)).getUTCDate();
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    start: `${y}-${pad(firstMonth)}-01`,
    end: `${y}-${pad(lastMonth)}-${pad(lastDay)}`,
  };
}

export type RenewalCandidate = {
  employeeId: string;
  name: string;
  role: string;
  salaryUsd: number | null;
  clientId: string | null;
  clientName: string | null;
  /** End of the contract that runs latest, or null if none on file. */
  lastContractEnd: Date | null;
  lastContractId: string | null;
  hasContract: boolean;
};

/**
 * Active staff whose contract coverage has run out as of `asOfIso`: their
 * latest-ending contract ended before that date, or they have none at all.
 * A contract with no end date counts as still running.
 */
export async function getRenewalCandidates(
  asOfIso: string
): Promise<RenewalCandidate[]> {
  const asOf = new Date(asOfIso);
  const users = await prisma.user.findMany({
    where: { active: true, role: { in: ["EMPLOYEE", "MANAGER"] } },
    orderBy: { name: "asc" },
    include: {
      profile: { select: { salaryUsd: true } },
      contracts: {
        select: { id: true, contractEnd: true, clientId: true, client: { select: { name: true } } },
      },
      assignments: {
        where: { active: true },
        orderBy: { startDate: "desc" },
        take: 1,
        select: { clientId: true, client: { select: { name: true } } },
      },
    },
  });

  const out: RenewalCandidate[] = [];
  for (const u of users) {
    const openEnded = u.contracts.some((c) => c.contractEnd == null);
    if (openEnded) continue;
    const latest = [...u.contracts].sort(
      (a, b) => b.contractEnd!.getTime() - a.contractEnd!.getTime()
    )[0];
    if (latest && latest.contractEnd! >= asOf) continue;

    const assignment = u.assignments[0];
    out.push({
      employeeId: u.id,
      name: u.name,
      role: u.role,
      salaryUsd: u.profile?.salaryUsd != null ? Number(u.profile.salaryUsd) : null,
      clientId: latest?.clientId ?? assignment?.clientId ?? null,
      clientName: latest?.client?.name ?? assignment?.client.name ?? null,
      lastContractEnd: latest?.contractEnd ?? null,
      lastContractId: latest?.id ?? null,
      hasContract: !!latest,
    });
  }
  return out;
}
