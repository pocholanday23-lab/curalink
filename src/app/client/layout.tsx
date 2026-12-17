import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";
import { ImpersonationBanner } from "@/components/impersonation-banner";
import { AhoraSidebar, AhoraTopBar, type AhoraLink } from "@/components/ahora/shell";

const links: AhoraLink[] = [
  { href: "/client/reports", label: "Reports", icon: "reports" },
  { href: "/client/profile", label: "Profile", icon: "profile" },
];

export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser("CLIENT");
  // The session keeps the name from sign-in; read it fresh so a change made on
  // the Profile page shows straight away.
  const account = await prisma.user.findUnique({
    where: { id: user.id },
    select: { name: true },
  });
  const name = account?.name ?? user.name ?? "";

  return (
    <div className="flex min-h-screen">
      <AhoraSidebar links={links} labeled />
      <div className="flex min-w-0 flex-1 flex-col bg-white text-neutral-900">
        {user.impersonatorId && (
          <ImpersonationBanner
            name={name}
            impersonatorName={user.impersonatorName}
          />
        )}
        <AhoraTopBar userName={name} roleLabel="Client" />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
