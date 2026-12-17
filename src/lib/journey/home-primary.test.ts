import { describe, expect, it } from "vitest";
import { homePrimaryAction } from "./home-primary";

describe("personal home primary action", () => {
  it("offers Today's Journey when there is no collection in progress", () => {
    expect(
      homePrimaryAction({ loading: false, hasCurrent: false, nextLoading: false, hasNext: false }),
    ).toBe("today");
  });

  it("offers Continue when a real next journey is available", () => {
    expect(
      homePrimaryAction({ loading: false, hasCurrent: true, nextLoading: false, hasNext: true }),
    ).toBe("continue");
  });

  it("keeps the continue card while its next journey loads", () => {
    expect(
      homePrimaryAction({ loading: false, hasCurrent: true, nextLoading: true, hasNext: false }),
    ).toBe("continue");
  });

  it("waits for the initial progress read before choosing", () => {
    expect(
      homePrimaryAction({ loading: true, hasCurrent: false, nextLoading: false, hasNext: false }),
    ).toBe("loading");
  });

  it("falls back to Today if an unfinished row has no resolvable next journey", () => {
    expect(
      homePrimaryAction({ loading: false, hasCurrent: true, nextLoading: false, hasNext: false }),
    ).toBe("today");
  });
});
