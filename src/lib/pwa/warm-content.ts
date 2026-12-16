import { publicContent } from "@/lib/content/public-repository";
import type { Locale } from "@/lib/i18n";

const WARM_KEY = "lumena:offline:warmed";

/**
 * Asks for today's journey and the library once per day and language, purely
 * so the offline worker stores them: a reader who installs the app and opens
 * it later with no connection still finds today's reading. Results are
 * discarded and nothing on screen changes.
 */
export async function warmOfflineContent(locale: Locale): Promise<void> {
  const stamp = `${new Date().toISOString().slice(0, 10)}:${locale}`;
  try {
    if (window.sessionStorage.getItem(WARM_KEY) === stamp) return;
  } catch {
    /* storage unavailable: warm anyway */
  }
  const results = await Promise.allSettled([
    publicContent.getDailyJourney(locale),
    publicContent.getCollections(locale),
    publicContent.searchJourneys({ limit: 60 }, locale),
  ]);
  if (results.every((result) => result.status === "fulfilled")) {
    try {
      window.sessionStorage.setItem(WARM_KEY, stamp);
    } catch {
      /* ignore */
    }
  }
}
