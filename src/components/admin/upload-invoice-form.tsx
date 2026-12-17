"use client";

import { useActionState } from "react";
import { uploadInvoiceAction } from "@/lib/actions/uploaded-invoices";
import { Button, ErrorText, Field, Input, Select } from "@/components/ui";

export function UploadInvoiceForm({
  clients,
}: {
  clients: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(uploadInvoiceAction, undefined);

  return (
    <form action={action} className="flex flex-col gap-4">
      <ErrorText>{state?.error}</ErrorText>
      {state?.ok && (
        <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-900">
          {state.ok}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Client" htmlFor="clientId">
          <Select id="clientId" name="clientId" defaultValue={clients[0]?.id} required>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Invoice number" htmlFor="number">
          <Input id="number" name="number" required />
        </Field>
        <Field label="Amount (USD)" htmlFor="amountUsd">
          <Input id="amountUsd" name="amountUsd" type="number" step="0.01" min="0" required />
        </Field>
        <Field label="Invoice date" htmlFor="invoiceDate">
          <Input id="invoiceDate" name="invoiceDate" type="date" required />
        </Field>
        <Field label="Due date (optional)" htmlFor="dueDate">
          <Input id="dueDate" name="dueDate" type="date" />
        </Field>
        <Field label="Status" htmlFor="status">
          <Select id="status" name="status" defaultValue="UNPAID">
            <option value="UNPAID">Unpaid</option>
            <option value="PAID">Paid</option>
          </Select>
        </Field>
      </div>
      <Field label="Invoice PDF" htmlFor="file">
        <Input id="file" name="file" type="file" accept="application/pdf" required />
      </Field>
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Uploading..." : "Upload invoice"}
      </Button>
    </form>
  );
}
