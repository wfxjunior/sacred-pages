// Remembers which Today puzzle a reader left unfinished, so coming back the
// same day reopens that exact puzzle (same words, same layout, same finds)
// instead of dealing a new one. A finished or untouched puzzle is never
// resumed: those visits get a fresh draw.

export const RESUME_KEY = "lumena:today:resume";

export interface PuzzleResume {
  /** Local calendar day (YYYY-MM-DD) the puzzle belongs to. */
  day: string;
  /** Journey the puzzle was drawn for (`daily` or the chosen slug). */
  journey: string;
  session: string;
  variant: number;
  difficulty: string;
  words: string[];
  found: number;
  total: number;
}

/** The saved puzzle, only when it is still worth reopening right now. */
export function parseResume(
  raw: string | null | undefined,
  now: { day: string; journey: string },
): PuzzleResume | null {
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!value || typeof value !== "object") return null;
  const r = value as Partial<PuzzleResume>;
  if (
    typeof r.day !== "string" ||
    typeof r.journey !== "string" ||
    typeof r.session !== "string" ||
    typeof r.difficulty !== "string" ||
    typeof r.variant !== "number" ||
    typeof r.found !== "number" ||
    typeof r.total !== "number" ||
    !Array.isArray(r.words) ||
    !r.words.every((w) => typeof w === "string")
  ) {
    return null;
  }
  if (r.day !== now.day || r.journey !== now.journey) return null;
  if (r.words.length === 0) return null;
  // Nothing found yet, or everything found: start a new puzzle instead.
  if (r.found <= 0 || r.found >= r.total) return null;
  return {
    day: r.day,
    journey: r.journey,
    session: r.session,
    variant: r.variant,
    difficulty: r.difficulty,
    words: r.words,
    found: r.found,
    total: r.total,
  };
}

/** The pinned list when every word still belongs to the journey's pool —
 * otherwise null, so a changed language or edited journey draws normally. */
export function pinnedDraw(
  pool: readonly string[],
  pinned: readonly string[] | null | undefined,
): string[] | null {
  if (!pinned || pinned.length === 0) return null;
  const known = new Set(pool.map((w) => w.toUpperCase()));
  return pinned.every((w) => known.has(w.toUpperCase())) ? [...pinned] : null;
}
