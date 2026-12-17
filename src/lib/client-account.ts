import "server-only";
import { notFound } from "next/navigation";
import { getSessionUser, requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

async function findClientOf(userId: string) {
  const account = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      active: true,
      role: true,
      client: { select: { id: true, name: true } },
    },
  });
  return account?.active && account.role === "CLIENT" ? account.client : null;
}

/**
 * The company the signed-in client login belongs to. Read from the database
 * on every request, so deactivating a login cuts access immediately even if
 * its session is still open.
 */
export async function requireClient() {
  const user = await requireUser("CLIENT");
  const client = await findClientOf(user.id);
  if (!client) notFound();
  return client;
}

/** Admins can open any shared invoice; a client login only its own company's. */
export async function canViewInvoicesOf(clientId: string): Promise<boolean> {
  const user = await getSessionUser();
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  if (user.role !== "CLIENT") return false;
  return (await findClientOf(user.id))?.id === clientId;
}
