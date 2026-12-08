"use client";

import { useActionState, useState } from "react";
import {
  setEmployeePasswordAction,
  type SetPasswordState,
} from "@/lib/actions/hr";
import { Button, ErrorText, Input } from "@/components/ui";

export function SetPasswordButton({ employeeId }: { employeeId: string }) {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [state, action, pending] = useActionState(
    async (prev: SetPasswordState, formData: FormData) => {
      const result = await setEmployeePasswordAction(employeeId, prev, formData);
      // Close the panel and flash a confirmation once the password is saved.
      if (result?.ok) {
        setOpen(false);
        setSaved(true);
        setTimeout(() => setSaved(false), 4000);
      }
      return result;
    },
    undefined
  );

  return (
    <div className="relative">
      <Button
        type="button"
        variant="secondary"
        onClick={() => {
          setOpen((o) => !o);
          setSaved(false);
        }}
      >
        {saved ? "Password set ✓" : "Set password"}
      </Button>
      {open && (
        <form
          action={action}
          className="absolute right-0 top-full z-20 mt-2 flex w-72 flex-col gap-3 rounded-lg border border-black/10 bg-white p-4 shadow-lg"
        >
          <ErrorText>{state?.error}</ErrorText>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-neutral-700">
            New password
            <Input
              name="password"
              type="text"
              autoComplete="off"
              minLength={8}
              required
              autoFocus
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-neutral-700">
            <input type="checkbox" name="mustChange" defaultChecked />
            Require change at next login
          </label>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
