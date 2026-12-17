import Link from "next/link";

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="mb-4 inline-flex items-center gap-2 rounded-md border border-black/15 bg-white px-3 py-1.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-black/5 print:hidden"
    >
      <span aria-hidden="true">←</span>
      {label}
    </Link>
  );
}
