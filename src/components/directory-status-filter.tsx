"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Field, Select } from "@/components/ui";
import type { StatusFilter } from "@/lib/status-filter";

/**
 * Applies the status filter as soon as the dropdown changes — no button.
 * `defaultStatus` is what the page shows with no ?status= in the URL, and must
 * match what it passes to parseStatusFilter.
 * `keepParams` lists other query params (e.g. payPeriodId) to carry over.
 */
export function DirectoryStatusFilter({
  value,
  defaultStatus = "all",
  keepParams = [],
}: {
  value: StatusFilter;
  defaultStatus?: StatusFilter;
  keepParams?: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [selected, setSelected] = useState<StatusFilter>(value);

  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-black/10 px-4 py-3">
      <Field label="Status" htmlFor="status">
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
      </Field>
    </div>
  );
}
