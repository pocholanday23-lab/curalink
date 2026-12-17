"use server";

import { revalidatePath } from "next/cache";
import { requireClient } from "@/lib/client-account";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

type Values = { firstName: string; lastName: string; email: string };

export type ClientProfileState =
  | { error: string; values: Values }
  | { ok: true; values: Values }
  | undefined;

/**
 * A client login editing its own name and email. The record is always the
 * signed-in user's, and nothing else (role, company, username) can be changed
 * here. Passwords go through changePasswordAction.
 */
export async function saveClientProfileAction(
  _prevState: ClientProfileState,
  formData: FormData
): Promise<ClientProfileState> {
  const user = await requireUser("CLIENT");
  await requireClient();

  const values = {
    firstName: String(formData.get("firstName") ?? "").trim(),
    lastName: String(formData.get("lastName") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
  };

  if (!values.firstName || !values.lastName) {
    return { error: "First name and last name are required.", values };
  }
  if (values.firstName.length > 100 || values.lastName.length > 100) {
    return { error: "That name is too long.", values };
  }
  if (values.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    return { error: "Enter a valid email address.", values };
  }

  const clash = await prisma.user.findUnique({ where: { email: values.email } });
  if (clash && clash.id !== user.id) {
    return {
      error: "That email is already in use by another account.",
      values,
    };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { ...values, name: `${values.firstName} ${values.lastName}` },
  });

  revalidatePath("/client", "layout");
  revalidatePath("/admin/clients/[id]/edit", "page");
  return { ok: true, values };
}
