import { requireUser } from "@/lib/dal";
import { ImpersonationBanner } from "@/components/impersonation-banner";
import { AhoraSidebar, AhoraTopBar, type AhoraLink } from "@/components/ahora/shell";

const links: AhoraLink[] = [
  { href: "/client/reports", label: "Reports", icon: "reports" },
];

export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser("CLIENT");

  return (
    <div className="flex min-h-screen">
      <AhoraSidebar links={links} labeled />
      <div className="flex min-w-0 flex-1 flex-col bg-white text-neutral-900">
        {user.impersonatorId && (
          <ImpersonationBanner
            name={user.name ?? user.email ?? ""}
            impersonatorName={user.impersonatorName}
          />
        )}
        <AhoraTopBar userName={user.name ?? user.email ?? ""} roleLabel="Client" />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
