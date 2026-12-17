"use client";

import { Button } from "@/components/ui";

export function ImpersonateButton({
  employeeId,
  disabled,
  label = "Log in as",
}: {
  employeeId: string;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <Button
      type="button"
      variant="secondary"
      disabled={disabled}
      onClick={() =>
        window.open(`/admin/impersonate/${employeeId}`, "_blank", "noopener")
      }
      className="px-3 py-1 text-xs"
    >
      {label}
    </Button>
  );
}
