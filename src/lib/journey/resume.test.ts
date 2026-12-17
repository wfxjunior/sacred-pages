import { describe, expect, it } from "vitest";
import { nextJourney, resumeFraction, startedCollections } from "./resume";

const row = (
  collection_id: string,
  journeys_completed: number,
  journeys_available: number,
  last_activity_at: string | null,
  completed_at: string | null = null,
) => ({ collection_id, journeys_completed, journeys_available, completed_at, last_activity_at });

describe("continue where the reader left off", () => {
  it("shows nothing to a reader who has not started any collection", () => {
    expect(startedCollections([])).toEqual([]);
    expect(startedCollections([row("a", 0, 5, null)])).toEqual([]);
  });

  it("lists only unfinished collections, most recent activity first", () => {
    const result = startedCollections([
      row("old", 1, 3, "2026-08-01T00:00:00Z"),
      row("done", 3, 3, "2026-12-01T00:00:00Z", "2026-12-01T00:00:00Z"),
      row("recent", 2, 7, "2026-11-17T00:00:00Z"),
    ]);
    expect(result.map((r) => r.collection_id)).toEqual(["recent", "old"]);
  });

  it("resumes at the first journey not yet completed, in collection order", () => {
    const journeys = [{ id: "j1" }, { id: "j2" }, { id: "j3" }];
    expect(nextJourney(journeys, new Set(["j1"]))?.id).toBe("j2");
    expect(nextJourney(journeys, new Set(["j1", "j3"]))?.id).toBe("j2");
    expect(nextJourney(journeys, new Set(["j1", "j2", "j3"]))).toBeNull();
  });

  it("keeps the progress share between 0 and 1", () => {
    expect(resumeFraction(2, 3)).toBeCloseTo(2 / 3);
    expect(resumeFraction(5, 3)).toBe(1);
    expect(resumeFraction(1, 0)).toBe(0);
  });
});
