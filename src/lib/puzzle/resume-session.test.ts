import { describe, expect, it } from "vitest";
import { parseResume, pinnedDraw, type PuzzleResume } from "./resume-session";

const saved: PuzzleResume = {
  day: "2026-12-17",
  journey: "daily",
  session: "s4",
  variant: 91,
  difficulty: "gentle",
  words: ["LISTEN", "RIVER", "LYDIA", "WELCOME", "PURPLE", "OPENED"],
  found: 3,
  total: 6,
};
const now = { day: "2026-12-17", journey: "daily" };

describe("resuming an unfinished puzzle", () => {
  it("reopens the same puzzle when the reader left with 3 of 6 words found", () => {
    const resume = parseResume(JSON.stringify(saved), now);
    expect(resume?.session).toBe("s4");
    expect(resume?.words).toEqual(saved.words);
    expect(resume?.found).toBe(3);
  });

  it("starts fresh once every word was found", () => {
    expect(parseResume(JSON.stringify({ ...saved, found: 6 }), now)).toBeNull();
  });

  it("starts fresh when no word was found yet", () => {
    expect(parseResume(JSON.stringify({ ...saved, found: 0 }), now)).toBeNull();
  });

  it("does not carry a puzzle into another day or another journey", () => {
    expect(parseResume(JSON.stringify(saved), { ...now, day: "2026-12-18" })).toBeNull();
    expect(parseResume(JSON.stringify(saved), { ...now, journey: "refuge-in-god" })).toBeNull();
  });

  it("ignores missing or damaged data", () => {
    expect(parseResume(null, now)).toBeNull();
    expect(parseResume("{not json", now)).toBeNull();
    expect(parseResume(JSON.stringify({ ...saved, words: "LISTEN" }), now)).toBeNull();
  });
});

describe("pinnedDraw", () => {
  it("keeps the saved words while they belong to the journey", () => {
    expect(pinnedDraw(["listen", "river", "lydia"], ["LISTEN", "RIVER"])).toEqual([
      "LISTEN",
      "RIVER",
    ]);
  });

  it("drops the saved words when the journey no longer has them", () => {
    expect(pinnedDraw(["OUVIR", "RIO"], ["LISTEN", "RIVER"])).toBeNull();
    expect(pinnedDraw(["LISTEN"], null)).toBeNull();
  });
});
