import { describe, expect, it } from "vitest";
import { christmasStep, isChristmasSeason } from "./christmas";

const days = Array.from({ length: 7 }, (_, i) => ({ id: `d${i + 1}` }));

describe("christmas journey card", () => {
  it("shows from 1 December through 6 January only", () => {
    expect(isChristmasSeason(new Date(2026, 10, 30))).toBe(false);
    expect(isChristmasSeason(new Date(2026, 11, 1))).toBe(true);
    expect(isChristmasSeason(new Date(2026, 11, 25))).toBe(true);
    expect(isChristmasSeason(new Date(2027, 0, 6))).toBe(true);
    expect(isChristmasSeason(new Date(2027, 0, 7))).toBe(false);
  });

  it("starts a new reader on day 1 of 7", () => {
    const step = christmasStep(days, new Set());
    expect(step).toMatchObject({ day: 1, total: 7, completed: 0 });
    expect(step.next?.id).toBe("d1");
  });

  it("opens the first day not yet completed, in order", () => {
    const step = christmasStep(days, new Set(["d1", "d2", "d4"]));
    expect(step).toMatchObject({ day: 3, completed: 3 });
    expect(step.next?.id).toBe("d3");
  });

  it("has nothing left once all seven days are complete", () => {
    const step = christmasStep(days, new Set(days.map((d) => d.id)));
    expect(step).toMatchObject({ day: 7, completed: 7, next: null });
  });
});
