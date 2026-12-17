// Pure rules behind "Continue" on the reader's home: which collections count
// as started, and which journey comes next. No sample data ever enters here —
// an empty input gives an empty answer.

export type ResumeProgressRow = {
  readonly collection_id: string;
  readonly journeys_completed: number;
  readonly journeys_available: number;
  readonly completed_at: string | null;
  readonly last_activity_at: string | null;
};

/** Collections the reader began and has not finished, most recent first. */
export function startedCollections<T extends ResumeProgressRow>(rows: readonly T[]): T[] {
  return rows
    .filter(
      (row) =>
        row.journeys_completed > 0 &&
        row.completed_at === null &&
        row.journeys_completed < row.journeys_available,
    )
    .sort((a, b) => (b.last_activity_at ?? "").localeCompare(a.last_activity_at ?? ""));
}

/** The first journey, in the collection's own order, not yet completed. */
export function nextJourney<T extends { readonly id: string }>(
  ordered: readonly T[],
  completedIds: ReadonlySet<string>,
): T | null {
  return ordered.find((journey) => !completedIds.has(journey.id)) ?? null;
}

/** Completed share, 0..1, never above 1 even if the collection grew or shrank. */
export function resumeFraction(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(1, completed / total));
}
