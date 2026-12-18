import { describe, expect, it } from "vitest";
import { canSubmit, captchaOptions, humanCheckEnabled } from "./human-check";

describe("human check", () => {
  it("is off without a site key and on with one", () => {
    expect(humanCheckEnabled("")).toBe(false);
    expect(humanCheckEnabled("   ")).toBe(false);
    expect(humanCheckEnabled("0x4AAAAAAA")).toBe(true);
  });

  it("blocks submitting until a token exists when the check is on", () => {
    expect(canSubmit(null, true)).toBe(false);
    expect(canSubmit("tok", true)).toBe(true);
  });

  it("never blocks submitting when the check is off", () => {
    expect(canSubmit(null, false)).toBe(true);
  });

  it("sends the token only when there is one", () => {
    expect(captchaOptions("tok")).toEqual({ captchaToken: "tok" });
    expect(captchaOptions(null)).toEqual({});
    expect(captchaOptions("")).toEqual({});
  });
});
