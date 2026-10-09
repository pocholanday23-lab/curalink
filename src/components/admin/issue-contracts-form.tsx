"use client";

import { useActionState, useRef, useState } from "react";
import { Button, ErrorText, Field, Input, Select, Table, Td, Th } from "@/components/ui";
import {
  issueContractsAction,
  type IssueContractsState,
} from "@/lib/actions/issued-contracts";

export type RenewalRow = {
  employeeId: string;
  name: string;
  roleLabel: string;
  lastEndLabel: string;
  lastContractId: string;
  salaryUsd: string;
  clientId: string;
};

/**
 * Bulk renewal: one shared period, a row per person whose contract has run
 * out, each with its own USD fee (defaults to their profile's salaryUsd).
 */
export function IssueContractsForm({
  rows,
  clients,
  defaultStart,
  defaultEnd,
  defaultAgreementDate,
}: {
  rows: RenewalRow[];
  clients: { id: string; name: string }[];
  defaultStart: string;
  defaultEnd: string;
  defaultAgreementDate: string;
}) {
  const [state, formAction, pending] = useActionState<IssueContractsState, FormData>(
    issueContractsAction,
    undefined
  );
  const [checked, setChecked] = useState<Set<string>>(
    () => new Set(rows.filter((r) => r.salaryUsd).map((r) => r.employeeId))
  );

  const toggle = (id: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allChecked = rows.length > 0 && checked.size === rows.length;
  const formRef = useRef<HTMLFormElement>(null);

  /** Open an unsaved preview of one row's contract with the values as currently entered. */
  const preview = (r: RenewalRow) => {
    const form = formRef.current;
    if (!form) return;
    const val = (name: string) =>
      (form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null)?.value ?? "";
    const qs = new URLSearchParams({
      employeeId: r.employeeId,
      start: val("contractStart"),
      end: val("contractEnd"),
      agreementDate: val("agreementDate"),
      fee: val(`fee:${r.employeeId}`),
      clientId: val(`client:${r.employeeId}`),
      previous: r.lastContractId,
    });
    window.open(`/print/contracts/preview?${qs}`, "_blank", "noopener");
  };

  if (state?.issuedIds?.length) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-green-700">{state.ok}</p>
        <p className="text-sm text-neutral-700">
          Print them, have each contractor sign, then attach the signed copy on
          each contract&apos;s page (listed below under All contracts).
        </p>
        <a
          href={`/print/contracts?ids=${state.issuedIds.join(",")}`}
          target="_blank"
          rel="noopener"
          className="self-start rounded-md bg-[var(--ahora-chrome)] px-4 py-2 text-sm font-medium text-white hover:bg-[#163d24]"
        >
          Open all {state.issuedIds.length} for printing
        </a>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <p className="text-sm text-neutral-600">
        Everyone active has a contract that&apos;s still running.
      </p>
    );
  }

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4">
      <ErrorText>{state?.error}</ErrorText>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Engagement start" htmlFor="bulk-start">
          <Input id="bulk-start" name="contractStart" type="date" required defaultValue={defaultStart} />
        </Field>
        <Field label="Engagement end" htmlFor="bulk-end">
          <Input id="bulk-end" name="contractEnd" type="date" required defaultValue={defaultEnd} />
        </Field>
        <Field label="Agreement date" htmlFor="bulk-agreement">
          <Input
            id="bulk-agreement"
            name="agreementDate"
            type="date"
            required
            defaultValue={defaultAgreementDate}
          />
        </Field>
      </div>

      <Table>
        <thead>
          <tr>
            <Th className="w-10">
              <input
                type="checkbox"
                aria-label="Select all"
                checked={allChecked}
                onChange={() =>
                  setChecked(allChecked ? new Set() : new Set(rows.map((r) => r.employeeId)))
                }
              />
            </Th>
            <Th>Name</Th>
            <Th>Last contract ended</Th>
            <Th>End client</Th>
            <Th>Service fee (USD / mo)</Th>
            <Th>
              <span className="sr-only">Preview</span>
            </Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const on = checked.has(r.employeeId);
            return (
              <tr key={r.employeeId}>
                <Td>
                  <input
                    type="checkbox"
                    name="employeeId"
                    value={r.employeeId}
                    aria-label={`Issue a contract to ${r.name}`}
                    checked={on}
                    onChange={() => toggle(r.employeeId)}
                  />
                  <input type="hidden" name={`previous:${r.employeeId}`} value={r.lastContractId} />
                </Td>
                <Td>
                  <span className="font-medium">{r.name}</span>
                  {r.roleLabel && (
                    <span className="ml-2 text-xs text-neutral-500">{r.roleLabel}</span>
                  )}
                </Td>
                <Td>{r.lastEndLabel}</Td>
                <Td>
                  <Select
                    name={`client:${r.employeeId}`}
                    defaultValue={r.clientId}
                    aria-label={`End client for ${r.name}`}
                    className="min-w-36"
                  >
                    <option value="">To be assigned</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </Td>
                <Td>
                  <Input
                    name={`fee:${r.employeeId}`}
                    inputMode="decimal"
                    defaultValue={r.salaryUsd}
                    placeholder="No USD salary on file"
                    aria-label={`USD service fee for ${r.name}`}
                    className="w-32"
                    required={on}
                  />
                </Td>
                <Td className="text-right">
                  <Button
                    type="button"
                    variant="secondary"
                    className="px-3 py-1 text-xs"
                    onClick={() => preview(r)}
                  >
                    Preview
                  </Button>
                </Td>
              </tr>
            );
          })}
        </tbody>
      </Table>

      <Button type="submit" disabled={pending || checked.size === 0} className="self-start">
        {pending
          ? "Issuing..."
          : `Issue ${checked.size} contract${checked.size === 1 ? "" : "s"}`}
      </Button>
    </form>
  );
}
