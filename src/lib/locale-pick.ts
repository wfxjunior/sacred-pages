/**
 * Which language the app opens in.
 *
 * Order: a language named in the link (?lang=pt), then the choice the reader
 * saved in the app, then the device's own languages, then English.
 */
export function pickLocale<L extends string>(
  supported: readonly L[],
  input: { linked?: string | null; saved?: string | null; device?: readonly string[] },
): { locale: L; persist: boolean } {
  const match = (value: string | null | undefined): L | null => {
    if (!value) return null;
    const base = value.toLowerCase().split(/[-_]/)[0];
    return supported.find((code) => code === base) ?? null;
  };
  const linked = match(input.linked);
  if (linked) return { locale: linked, persist: true };
  const saved = match(input.saved);
  if (saved) return { locale: saved, persist: false };
  for (const language of input.device ?? []) {
    const found = match(language);
    if (found) return { locale: found, persist: false };
  }
  return { locale: (supported.find((code) => code === "en") ?? supported[0]) as L, persist: false };
}
