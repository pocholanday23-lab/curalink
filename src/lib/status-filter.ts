export type StatusFilter = "all" | "active" | "inactive";

/** Missing or unrecognised values fall back to `defaultStatus`. */
export function parseStatusFilter(
  value: string | undefined,
  defaultStatus: StatusFilter = "all"
): StatusFilter {
  return value === "active" || value === "inactive" || value === "all"
    ? value
    : defaultStatus;
}
