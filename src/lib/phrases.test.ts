import { describe, expect, it } from "vitest";
import { PHRASES } from "./phrases.data";
import { translatePhrase } from "./phrases";

describe("phrase translations", () => {
  it("keeps English as written", () => {
    expect(translatePhrase("Start Free", "en")).toBe("Start Free");
  });

  it("translates a known sentence into Portuguese and Spanish", () => {
    expect(translatePhrase("Start Free", "pt")).toBe("Começar Grátis");
    expect(translatePhrase("Start Free", "es")).toBe("Comenzar Gratis");
  });

  it("falls back to English for an unknown sentence instead of showing a key", () => {
    expect(translatePhrase("Not in the dictionary", "pt")).toBe("Not in the dictionary");
  });

  it("has both languages for every phrase", () => {
    const incomplete = Object.entries(PHRASES).filter(([, [pt, es]]) => !pt.trim() || !es.trim());
    expect(incomplete).toEqual([]);
  });
});
