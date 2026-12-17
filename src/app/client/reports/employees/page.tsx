import { requireClient } from "@/lib/client-account";
import { getClientReport } from "@/lib/client-report";
import { formatCurrency, formatDate } from "@/lib/format";
import { PageHeader, Table, Td, Th } from "@/components/ui";
import { PrintButton } from "@/components/print-button";

export default async function ClientEmployeesPage() {
  const client = await requireClient();
  const rows = await getClientReport(client.id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Employees"
        description={`${client.name} · ${rows.length} active employee${
          rows.length === 1 ? "" : "s"
        } · as of ${formatDate(new Date())}`}
        actions={<PrintButton />}
      />
      <Table>
        <thead>
          <tr>
            <Th>Employee name</Th>
            <Th>Date of employment</Th>
            <Th>Contract start</Th>
            <Th>Contract end</Th>
            <Th>Bill rate (USD / month)</Th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <Td colSpan={5} className="text-black/50">
                No active employees.
              </Td>
            </tr>
          )}
          {rows.map((r) => (
            <tr key={r.employeeId} className="border-t border-black/5">
              <Td>{r.name}</Td>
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
