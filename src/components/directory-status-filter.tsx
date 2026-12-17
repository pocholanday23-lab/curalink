"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Field, Label, Select } from "@/components/ui";
import type { StatusFilter } from "@/lib/status-filter";

/**
 * Applies the status filter as soon as the dropdown changes — no button.
 * `defaultStatus` is what the page shows with no ?status= in the URL, and must
 * match what it passes to parseStatusFilter.
 * `inline` lays it out on one line, to sit in a PageHeader's actions.
 * `keepParams` lists other query params (e.g. payPeriodId) to carry over.
 */
export function DirectoryStatusFilter({
  value,
  defaultStatus = "all",
  keepParams = [],
  inline = false,
}: {
  value: StatusFilter;
  defaultStatus?: StatusFilter;
  keepParams?: string[];
  inline?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [selected, setSelected] = useState<StatusFilter>(value);

  const select = (
    <Select
      id="status"
      name="status"
      value={selected}
      onChange={(e) => {
        const next = e.target.value as StatusFilter;
        setSelected(next);
        const params = new URLSearchParams();
        for (const key of keepParams) {
          const v = searchParams.get(key);
          if (v != null) params.set(key, v);
        }
        if (next !== defaultStatus) params.set("status", next);
        const qs = params.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname);
      }}
    >
      <option value="all">All</option>
      <option value="active">Active</option>
      <option value="inactive">Inactive</option>
    </Select>
  );

  if (inline) {
    return (
      <div className="flex items-center gap-2 print:hidden">
        <Label htmlFor="status">Status</Label>
        <div className="w-28">{select}</div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-black/10 px-4 py-3">
      <Field label="Status" htmlFor="status">
        {select}
      </Field>
    </div>
  );
}
