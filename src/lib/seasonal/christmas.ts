// Pure rules behind the Christmas card on the reader's home: when it shows,
// and which of the seven days comes next. Real completions only.

export const CHRISTMAS_COLLECTION_SLUG = "christmas-journey";

/** Advent through Epiphany, in the reader's own calendar: 1 Dec – 6 Jan. */
export function isChristmasSeason(now: Date): boolean {
  const month = now.getMonth();
  const day = now.getDate();
  return month === 11 || (month === 0 && day <= 6);
}

export type ChristmasStep<T> = {
  /** 1-based day the reader is on; equals `total` once everything is done. */
  day: number;
  total: number;
  completed: number;
  /** The next day to open, or null when all seven are complete. */
  next: T | null;
};

export function christmasStep<T extends { readonly id: string }>(
  ordered: readonly T[],
  completedIds: ReadonlySet<string>,
): ChristmasStep<T> {
  const total = ordered.length;
  const completed = ordered.filter((journey) => completedIds.has(journey.id)).length;
  const nextIndex = ordered.findIndex((journey) => !completedIds.has(journey.id));
  return {
    day: nextIndex === -1 ? total : nextIndex + 1,
    total,
    completed,
    next: nextIndex === -1 ? null : (ordered[nextIndex] ?? null),
  };
}
