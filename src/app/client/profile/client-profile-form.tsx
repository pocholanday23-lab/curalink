"use client";

import { useActionState } from "react";
import { saveClientProfileAction } from "@/lib/actions/client-profile";
import { Button, ErrorText, Field, Input } from "@/components/ui";

export function ClientProfileForm({
  initial,
}: {
  initial: { firstName: string; lastName: string; email: string };
}) {
  const [state, action, pending] = useActionState(
    saveClientProfileAction,
    undefined
  );
  // After an error, keep what they typed instead of resetting the form.
  const values = state?.values ?? initial;

  return (
    <form action={action} className="flex flex-col gap-4">
      <ErrorText>{state && "error" in state ? state.error : undefined}</ErrorText>
      {state && "ok" in state && (
        <p role="status" className="text-sm font-medium text-green-800">
          Your details were saved.
        </p>
      )}
      <Field label="First name" htmlFor="firstName">
        <Input
          id="firstName"
          name="firstName"
          defaultValue={values.firstName}
          autoComplete="given-name"
          maxLength={100}
          required
        />
      </Field>
      <Field label="Last name" htmlFor="lastName">
        <Input
          id="lastName"
          name="lastName"
          defaultValue={values.lastName}
          autoComplete="family-name"
          maxLength={100}
          required
        />
      </Field>
      <Field label="Email" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          defaultValue={values.email}
          autoComplete="email"
          maxLength={254}
          required
        />
      </Field>
      <Button type="submit" disabled={pending} className="mt-2 w-full">
        {pending ? "Saving..." : "Save details"}
      </Button>
    </form>
  );
}
