import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { registerServiceWorker } from "@/lib/pwa/register-sw";
import { warmOfflineContent } from "@/lib/pwa/warm-content";

/** Turns on offline support on the published site and shows a quiet line
 * that tells the reader when they are offline and what still works. */
export function OfflineNotice() {
  const { t, locale } = useI18n();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void registerServiceWorker().then((serving) => {
      if (serving && !cancelled && navigator.onLine) void warmOfflineContent(locale);
    });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  if (!offline) return null;

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-[60] flex justify-center px-4 md:bottom-5"
    >
      <span className="flex max-w-full items-center gap-2 rounded-full border border-border/70 bg-card/95 px-3.5 py-2 text-xs leading-snug text-muted-foreground shadow-md backdrop-blur">
        <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span className="min-w-0">{t("app.offline.notice")}</span>
      </span>
    </div>
  );
}
