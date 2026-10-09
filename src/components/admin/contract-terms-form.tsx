"use client";

import { useActionState, useRef, useState } from "react";
import { Button, ErrorText, Field, Input, Select, Textarea } from "@/components/ui";
import type { ContractActionState } from "@/lib/actions/contracts";

export type ContractTermsDefaults = {
  employeeId: string;
  clientId: string;
  contractStart: string;
  contractEnd: string;
  agreementDate: string;
  serviceFeeUsd: string;
  sowNotes: string;
  contractorAddress: string;
  previousContractId: string;
};

type EmployeeOption = { id: string; name: string; salaryUsd: string; clientId: string };

/**
 * Terms of an issued contract. `employees` given → create mode (pick who
 * it's for; fee and client prefill from their profile/assignment).
 * Otherwise edit mode for an existing contract.
 */
export function ContractTermsForm({
  action,
  defaults,
  clients,
  employees,
  submitLabel,
  locked,
}: {
  action: (state: ContractActionState, formData: FormData) => Promise<ContractActionState>;
  defaults: ContractTermsDefaults;
  clients: { id: string; name: string }[];
  employees?: EmployeeOption[];
  submitLabel: string;
  /** Set when the form can't be saved (e.g. a signed copy is attached). */
  locked?: string;
}) {
  const [state, formAction, pending] = useActionState<ContractActionState, FormData>(
    action,
    undefined
  );
  const [employeeId, setEmployeeId] = useState(defaults.employeeId);
  const [fee, setFee] = useState(defaults.serviceFeeUsd);
  const [clientId, setClientId] = useState(defaults.clientId);
  const formRef = useRef<HTMLFormElement>(null);

  /** Unsaved preview of the contract as currently filled in (create mode only). */
  const preview = () => {
    const form = formRef.current;
    if (!form) return;
    const val = (name: string) =>
      (form.elements.namedItem(name) as HTMLInputElement | null)?.value ?? "";
    const qs = new URLSearchParams({
      employeeId,
      start: val("contractStart"),
      end: val("contractEnd"),
      agreementDate: val("agreementDate"),
      fee,
      clientId,
      previous: defaults.previousContractId,
      sowNotes: val("sowNotes"),
    });
    window.open(`/print/contracts/preview?${qs}`, "_blank", "noopener");
  };

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4">
      <ErrorText>{state?.error ?? locked}</ErrorText>
      {state?.ok && <p className="text-sm text-green-700">{state.ok}</p>}
      <input type="hidden" name="previousContractId" value={defaults.previousContractId} />

      <div className="grid gap-4 sm:grid-cols-2">
        {employees ? (
          <Field label="Contractor" htmlFor="employeeId">
            <Select
              id="employeeId"
              name="employeeId"
              required
              value={employeeId}
              onChange={(e) => {
                setEmployeeId(e.target.value);
                const emp = employees.find((x) => x.id === e.target.value);
                if (emp) {
                  setFee(emp.salaryUsd);
                  if (emp.clientId) setClientId(emp.clientId);
                }
              }}
            >
              <option value="">Choose…</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </Select>
          </Field>
        ) : (
          <Field label="Contractor address" htmlFor="contractorAddress">
            <Input
              id="contractorAddress"
              name="contractorAddress"
              defaultValue={defaults.contractorAddress}
            />
          </Field>
        )}
        <Field label="End client" htmlFor="clientId">
          <Select
            id="clientId"
            name="clientId"
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
          >
            <option value="">To be assigned</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Engagement start" htmlFor="contractStart">
          <Input
            id="contractStart"
            name="contractStart"
            type="date"
            required
            defaultValue={defaults.contractStart}
          />
        </Field>
        <Field label="Engagement end" htmlFor="contractEnd">
          <Input
            id="contractEnd"
            name="contractEnd"
            type="date"
            required
            defaultValue={defaults.contractEnd}
          />
        </Field>
        <Field label="Service fee (USD / month)" htmlFor="serviceFeeUsd">
          <Input
            id="serviceFeeUsd"
            name="serviceFeeUsd"
            inputMode="decimal"
            required
            value={fee}
            onChange={(e) => setFee(e.target.value)}
          />
        </Field>
        <Field label="Agreement date" htmlFor="agreementDate">
          <Input
            id="agreementDate"
            name="agreementDate"
            type="date"
            required
            defaultValue={defaults.agreementDate}
          />
        </Field>
      </div>
      <Field label="Statement of Work (optional)" htmlFor="sowNotes">
        <Textarea
          id="sowNotes"
          name="sowNotes"
          rows={5}
          defaultValue={defaults.sowNotes}
          placeholder="Leave blank to use the standard Statement of Work (inbound sales & customer service for LumberFi)."
        />
      </Field>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending || !!locked}>
          {pending ? "Saving..." : submitLabel}
        </Button>
        {employees && (
          <Button type="button" variant="secondary" disabled={!employeeId} onClick={preview}>
            Preview
          </Button>
        )}
      </div>
    </form>
  );
}

/** Upload the signed (scanned) copy of an issued contract. */
export function SignedCopyForm({
  action,
  replacing,
}: {
  action: (state: ContractActionState, formData: FormData) => Promise<ContractActionState>;
  replacing: boolean;
}) {
  const [state, formAction, pending] = useActionState<ContractActionState, FormData>(
    action,
    undefined
  );
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <ErrorText>{state?.error}</ErrorText>
      {state?.ok && <p className="text-sm text-green-700">{state.ok}</p>}
      <Field label={replacing ? "Replace signed copy (PDF)" : "Signed copy (PDF)"} htmlFor="signed-file">
        <Input id="signed-file" name="file" type="file" accept="application/pdf" required />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending} className="self-start">
        {pending ? "Uploading..." : "Attach"}
      </Button>
    </form>
  );
}
