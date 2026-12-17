import { useCallback } from "react";
import { useI18n } from "@/lib/i18n";
import { PHRASES } from "@/lib/phrases.data";

/**
 * Translates a whole English sentence. Used by the long marketing pages, where
 * the English copy is the key; anything without an entry stays in English.
 */
export function translatePhrase(text: string, locale: "en" | "pt" | "es"): string {
  if (locale === "en") return text;
  const entry = PHRASES[text];
  if (!entry) return text;
  return (locale === "pt" ? entry[0] : entry[1]) || text;
}

export function useTx(): (text: string) => string {
  const { locale } = useI18n();
  return useCallback((text: string) => translatePhrase(text, locale), [locale]);
}
