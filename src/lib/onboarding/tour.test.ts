import { describe, expect, it } from "vitest";
import { TOUR_STEPS, shouldStartTour } from "./tour";
import { TOUR_EN, TOUR_ES, TOUR_PT } from "./tour-copy";

describe("guided tour language", () => {
  const chrome = ["tour.label", "tour.step", "tour.skip", "tour.back", "tour.next", "tour.done", "tour.replay"];
  const keys = [...chrome, ...TOUR_STEPS.flatMap((s) => [s.titleKey, s.bodyKey])];

  it("has every step written in English, Portuguese and Spanish", () => {
    for (const key of keys) {
      expect(TOUR_EN[key], `en ${key}`).toBeTruthy();
      expect(TOUR_PT[key], `pt ${key}`).toBeTruthy();
      expect(TOUR_ES[key], `es ${key}`).toBeTruthy();
    }
  });

  it("never leaves an English explanation in the Portuguese or Spanish tour", () => {
    for (const step of TOUR_STEPS) {
      expect(TOUR_PT[step.bodyKey]).not.toBe(TOUR_EN[step.bodyKey]);
      expect(TOUR_ES[step.bodyKey]).not.toBe(TOUR_EN[step.bodyKey]);
      expect(TOUR_PT[step.bodyKey]).not.toBe(TOUR_ES[step.bodyKey]);
    }
  });

  it("carries no leftover keys in any language", () => {
    expect(Object.keys(TOUR_PT).sort()).toEqual(Object.keys(TOUR_EN).sort());
    expect(Object.keys(TOUR_ES).sort()).toEqual(Object.keys(TOUR_EN).sort());
  });
});

describe("when the tour opens by itself", () => {
  const base = { loading: false, userId: "u1", seenOnDevice: false, onboardedAt: null };

  it("opens for a signed-in reader who has never seen it", () => {
    expect(shouldStartTour(base)).toBe(true);
  });

  it("stays closed for visitors and while the account is loading", () => {
    expect(shouldStartTour({ ...base, userId: null })).toBe(false);
    expect(shouldStartTour({ ...base, loading: true })).toBe(false);
    expect(shouldStartTour({ ...base, onboardedAt: undefined })).toBe(false);
  });

  it("never repeats once finished or skipped, on this device or another", () => {
    expect(shouldStartTour({ ...base, seenOnDevice: true })).toBe(false);
    expect(shouldStartTour({ ...base, onboardedAt: "2026-12-17T22:00:00Z" })).toBe(false);
  });
});
