"use server";

import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { generateUsername } from "@/lib/username";
import { sendClientInvite } from "@/lib/email/invite";

export type ClientAccessState =
  | { error: string }
  | {
      created: {
        name: string;
        email: string;
        username: string;
        password: string;
        emailStatus: "sent" | "failed" | "skipped";
      };
    }
  | undefined;

/** Create a report-only login for someone at a client emailing it only if asked to. */
export async function createClientLoginAction(
  clientId: string,
  _prevState: ClientAccessState,
  formData: FormData
): Promise<ClientAccessState> {
  const admin = await requireUser("ADMIN");

  const firstName = String(formData.get("firstName") ?? "").trim();
  const lastName = String(formData.get("lastName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!firstName || !lastName || !email.includes("@")) {
    return { error: "First name, last name and a valid email are required." };
  }

  const client = await prisma.client.findUnique({ where: { id: clientId } });
  if (!client) return { error: "Client not found." };
  if (await prisma.user.findUnique({ where: { email } })) {
    return { error: `A user with the email ${email} already exists.` };
  }

  // Outsiders get a random temporary password, not the shared staff default.
  const password = crypto.randomBytes(9).toString("base64url");
  const user = await prisma.user.create({
    data: {
      name: `${firstName} ${lastName}`,
      firstName,
      lastName,
      username: await generateUsername(firstName, lastName),
      email,
      passwordHash: await bcrypt.hash(password, 10),
      mustChangePassword: true,
      role: "CLIENT",
      clientId,
    },
  });

  const emailStatus =
    formData.get("sendEmail") !== "on"
      ? "skipped"
      : (await sendClientInvite(user, password, admin.id))
        ? "sent"
        : "failed";

  revalidatePath(`/admin/clients/${clientId}/edit`);
  return {
    created: {
      name: user.name,
      email,
      username: user.username,
      password,
      emailStatus,
    },
  };
}
