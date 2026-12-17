import { describe, expect, it } from "vitest";
import { pickLocale } from "./locale-pick";

const SUPPORTED = ["en", "pt", "es"] as const;

describe("pickLocale", () => {
  it("opens in Portuguese on a device set to Portuguese", () => {
    expect(pickLocale(SUPPORTED, { device: ["pt-BR", "en-US"] }).locale).toBe("pt");
  });
  it("falls back to English for a language the app does not have", () => {
    expect(pickLocale(SUPPORTED, { device: ["fr-FR", "de"] }).locale).toBe("en");
  });
  it("keeps the reader's saved choice over the device language", () => {
    expect(pickLocale(SUPPORTED, { saved: "es", device: ["pt-BR"] }).locale).toBe("es");
  });
  it("lets a shared link name the language and remembers it", () => {
    expect(pickLocale(SUPPORTED, { linked: "pt", saved: "en", device: ["en-US"] })).toEqual({
      locale: "pt",
      persist: true,
    });
  });
});
