"use client";

import { useActionState } from "react";
import {
  createClientLoginAction,
  type ClientAccessState,
} from "@/lib/actions/client-access";
import { setEmployeeActiveAction } from "@/lib/actions/hr";
import { ImpersonateButton } from "@/components/impersonate-button";
import { SetPasswordButton } from "@/components/set-password-button";
import { Badge, Button, ErrorText, Field, Input } from "@/components/ui";

type Login = {
  id: string;
  name: string;
  username: string;
  email: string;
  active: boolean;
};

export function ClientAccess({
  clientId,
  logins,
}: {
  clientId: string;
  logins: Login[];
}) {
  const [state, action, pending] = useActionState<ClientAccessState, FormData>(
    createClientLoginAction.bind(null, clientId),
    undefined
  );
  const created = state && "created" in state ? state.created : null;

  return (
    <div className="flex flex-col gap-4">
      {logins.map((l) => (
        <div
          key={l.id}
          className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 pb-3"
        >
          <div className="text-sm">
            <p className="font-medium">{l.name}</p>
            <p className="text-black/60">
              @{l.username} · {l.email}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={l.active ? "green" : "neutral"}>
              {l.active ? "Active" : "Inactive"}
            </Badge>
            <ImpersonateButton employeeId={l.id} disabled={!l.active} />
            <SetPasswordButton employeeId={l.id} />
            <form action={setEmployeeActiveAction.bind(null, l.id, !l.active)}>
              <Button type="submit" variant={l.active ? "danger" : "primary"}>
                {l.active ? "Deactivate" : "Activate"}
              </Button>
            </form>
          </div>
        </div>
      ))}

      {created && (
        <div className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-900">
          <p>
            Login created for {created.name}.{" "}
            {created.emailStatus === "sent"
              ? `The details were emailed to ${created.email}.`
              : created.emailStatus === "failed"
                ? "The email could not be sent, so pass these details on yourself."
                : "Nothing was emailed. Pass these details on when you're ready."}
          </p>
          <p className="mt-1">
            Username: <strong>{created.username}</strong> · Temporary password:{" "}
            <code className="font-semibold">{created.password}</code>
          </p>
          <p className="mt-1">This password is only shown once.</p>
        </div>
      )}

      <form action={action} className="flex max-w-lg flex-col gap-3">
        <ErrorText>{state && "error" in state ? state.error : undefined}</ErrorText>
        <div className="grid grid-cols-2 gap-4">
          <Field label="First name" htmlFor="accessFirstName">
            <Input id="accessFirstName" name="firstName" required />
          </Field>
          <Field label="Last name" htmlFor="accessLastName">
            <Input id="accessLastName" name="lastName" required />
          </Field>
        </div>
        <Field label="Email" htmlFor="accessEmail">
          <Input id="accessEmail" name="email" type="email" required />
        </Field>
        <label className="flex items-center gap-2 text-sm text-neutral-700">
          <input type="checkbox" name="sendEmail" />
          Email the login details to them now
        </label>
        <Button type="submit" disabled={pending} className="self-start">
          {pending ? "Creating..." : "Create login"}
        </Button>
      </form>
    </div>
  );
}
