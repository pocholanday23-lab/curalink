"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { sendContractAction } from "@/lib/actions/issued-contracts";
import type { ContractActionState } from "@/lib/actions/contracts";

/**
 * Emails one issued contract (as a PDF) to the contractor's registered
 * address, after a confirm that names the recipient.
 */
export function SendContractButton({
  contractId,
  name,
  email,
  sentLabel,
  compact,
}: {
  contractId: string;
  name: string;
  /** Registered address, or null when there isn't a real one. */
  email: string | null;
  sentLabel: string | null;
  compact?: boolean;
}) {
  const [state, formAction, pending] = useActionState<ContractActionState, FormData>(
    sendContractAction.bind(null, contractId),
    undefined
  );

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        const verb = sentLabel ? "Resend" : "Send";
        if (!window.confirm(`${verb} ${name}'s contract to ${email} as a PDF?`)) {
          e.preventDefault();
        }
      }}
      className={compact ? "inline-flex flex-col items-end gap-1" : "flex flex-col gap-3"}
    >
      {!compact && (
        <p className="text-sm text-neutral-700">
          {email ? (
            <>
              Sends the contract as a PDF attachment to <strong>{email}</strong>.
            </>
          ) : (
            <>{name} has no registered email address — add one on their profile first.</>
          )}
          {sentLabel && <span className="block text-neutral-600">Last sent {sentLabel}.</span>}
        </p>
      )}
      <Button
        type="submit"
        variant={compact ? "secondary" : "primary"}
        disabled={pending || !email}
        title={email ? `Email to ${email}` : "No registered email address"}
        className={compact ? "px-3 py-1 text-xs" : "self-start"}
      >
        {pending ? "Sending..." : sentLabel ? "Resend" : compact ? "Send" : "Send to contractor"}
      </Button>
      {state?.error && <p className="text-xs text-red-700">{state.error}</p>}
      {state?.ok && <p className="text-xs text-green-700">{state.ok}</p>}
    </form>
  );
}
