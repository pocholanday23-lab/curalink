import { requireClient } from "@/lib/client-account";
import { getClientReport } from "@/lib/client-report";
import { formatCurrency, formatDate } from "@/lib/format";
import { parseStatusFilter } from "@/lib/status-filter";
import { DirectoryStatusFilter } from "@/components/directory-status-filter";
import { BackLink } from "@/components/back-link";
import { Badge, PageHeader, Table, Td, Th } from "@/components/ui";
import { PrintButton } from "@/components/print-button";

export default async function ClientEmployeesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const client = await requireClient();
  const status = parseStatusFilter((await searchParams).status, "active");
  const rows = (await getClientReport(client.id)).filter(
    (r) => status === "all" || r.active === (status === "active")
  );

  return (
    <div>
      <BackLink href="/client/reports" label="Back to Reports" />
      <PageHeader
        title="Employees"
        description={`${client.name} · ${rows.length} ${
          status === "all" ? "" : `${status} `
        }employee${
          rows.length === 1 ? "" : "s"
        } · as of ${formatDate(new Date())}`}
        actions={
          <>
            <DirectoryStatusFilter value={status} defaultStatus="active" inline />
            <PrintButton />
          </>
        }
      />
      <Table>
        <thead>
          <tr>
            <Th>Employee name</Th>
            <Th>Status</Th>
            <Th>Date of employment</Th>
            <Th>Contract start</Th>
            <Th>Contract end</Th>
            <Th>Bill rate (USD / month)</Th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <Td colSpan={6} className="text-black/50">
                No {status === "all" ? "" : `${status} `}employees.
              </Td>
            </tr>
          )}
          {rows.map((r) => (
            <tr key={r.employeeId} className="border-t border-black/5">
              <Td>{r.name}</Td>
              <Td>
                <Badge tone={r.active ? "green" : "neutral"}>
                  {r.active ? "Active" : "Inactive"}
                </Badge>
              </Td>
              <Td>{r.employmentDate ? formatDate(r.employmentDate) : "—"}</Td>
              <Td>{r.contractStart ? formatDate(r.contractStart) : "—"}</Td>
              <Td>{r.contractEnd ? formatDate(r.contractEnd) : "—"}</Td>
              <Td>{r.billRateUsd != null ? formatCurrency(r.billRateUsd) : "—"}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
