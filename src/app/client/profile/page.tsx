import { ChangePasswordForm } from "@/app/change-password/change-password-form";
import { Card, PageHeader } from "@/components/ui";
import { requireClient } from "@/lib/client-account";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ClientProfileForm } from "./client-profile-form";

export default async function ClientProfilePage() {
  const user = await requireUser("CLIENT");
  const client = await requireClient();
  const account = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: {
      name: true,
      firstName: true,
      lastName: true,
      email: true,
      username: true,
    },
  });
  const [first, ...rest] = account.name.split(" ");

  return (
    <div>
      <PageHeader title="Profile" description={client.name} />
      <div className="grid items-start gap-6 md:grid-cols-2">
        <Card>
          <h2 className="text-sm font-semibold">Your details</h2>
          <p className="mb-4 mt-1 text-sm text-black/60">
            You sign in with the username <strong>{account.username}</strong>.
            Changing your name or email doesn&apos;t change it.
          </p>
          <ClientProfileForm
            initial={{
              firstName: account.firstName ?? first,
              lastName: account.lastName ?? rest.join(" "),
              email: account.email,
            }}
          />
        </Card>
        <Card>
          <h2 className="text-sm font-semibold">Password</h2>
          <p className="mb-4 mt-1 text-sm text-black/60">
            You&apos;ll be signed out and asked to sign in with the new one.
          </p>
          <ChangePasswordForm />
        </Card>
      </div>
    </div>
  );
}
