"use client";

import { deleteUploadedInvoiceAction } from "@/lib/actions/uploaded-invoices";
import { Button } from "@/components/ui";

export function DeleteInvoiceButton({ id, number }: { id: string; number: string }) {
  return (
    <form
      action={deleteUploadedInvoiceAction.bind(null, id)}
      onSubmit={(e) => {
        if (!confirm(`Delete invoice ${number}? The client will no longer see it.`)) {
          e.preventDefault();
        }
      }}
    >
      <Button type="submit" variant="danger" className="px-3 py-1 text-xs">
        Delete
      </Button>
    </form>
  );
}
