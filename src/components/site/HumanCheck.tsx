import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { TURNSTILE_SITE_KEY, humanCheckEnabled } from "@/lib/auth/human-check";
import { useI18n } from "@/lib/i18n";

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id: string) => void;
};

function api(): TurnstileApi | undefined {
  return (window as unknown as { turnstile?: TurnstileApi }).turnstile;
}

let loading: Promise<void> | null = null;
function loadScript(): Promise<void> {
  if (api()) return Promise.resolve();
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SCRIPT_SRC;
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => {
        loading = null;
        reject(new Error("turnstile failed to load"));
      };
      document.head.appendChild(s);
    });
  }
  return loading;
}

export type HumanCheckHandle = { reset: () => void };

/**
 * Cloudflare Turnstile widget. Renders nothing while no site key is set.
 * Tokens are single-use: call `reset()` after every submit attempt.
 */
export const HumanCheck = forwardRef<HumanCheckHandle, { onToken: (token: string | null) => void }>(
  function HumanCheck({ onToken }, ref) {
    const { locale } = useI18n();
    const host = useRef<HTMLDivElement>(null);
    const widgetId = useRef<string | null>(null);
    const onTokenRef = useRef(onToken);
    onTokenRef.current = onToken;
    const enabled = humanCheckEnabled();

    useImperativeHandle(ref, () => ({
      reset() {
        onTokenRef.current(null);
        if (widgetId.current) api()?.reset(widgetId.current);
      },
    }));

    useEffect(() => {
      if (!enabled) return;
      let cancelled = false;
      loadScript()
        .then(() => {
          const turnstile = api();
          if (cancelled || !host.current || !turnstile) return;
          widgetId.current = turnstile.render(host.current, {
            sitekey: TURNSTILE_SITE_KEY,
            language: locale === "pt" ? "pt-br" : locale,
            theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
            size: "flexible",
            callback: (token: string) => onTokenRef.current(token),
            "expired-callback": () => onTokenRef.current(null),
            "error-callback": () => onTokenRef.current(null),
          });
        })
        .catch(() => onTokenRef.current(null));
      return () => {
        cancelled = true;
        if (widgetId.current) api()?.remove(widgetId.current);
        widgetId.current = null;
      };
    }, [enabled, locale]);

    if (!enabled) return null;
    return <div ref={host} data-testid="human-check" className="min-h-[65px] w-full" />;
  },
);
