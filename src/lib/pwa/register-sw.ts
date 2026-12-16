// The single place the offline service worker is registered. It runs only on
// the published site: in dev, inside an iframe and on Lovable preview hosts it
// refuses, and removes any worker left behind, so previews never serve stale
// pages. `?sw=off` is the kill switch for a stuck installation.

const SW_PATH = "/sw.js";

/** Pages the installed app must be able to open with no connection. */
export const OFFLINE_PAGES = [
  "/",
  "/today",
  "/collections",
  "/play",
  "/play/daily",
  "/play/word-guess",
  "/play/unscramble",
  "/play/finish-the-verse",
  "/play/who-am-i",
] as const;

const PREVIEW_LABEL = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
const PREVIEW_DOMAINS = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];
const DEV_PROJECT_LABEL = /^project--[a-z0-9-]+-dev$/;
const EDITOR_DOMAINS = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"];

/** True for hosts where a service worker must never run. */
export function isPreviewHost(hostnameRaw: string): boolean {
  const hostname = hostnameRaw.toLowerCase();
  const label = hostname.split(".")[0] ?? "";
  if (PREVIEW_DOMAINS.some((domain) => hostname.endsWith(domain))) {
    if (PREVIEW_LABEL.test(label) || DEV_PROJECT_LABEL.test(label)) return true;
  }
  return EDITOR_DOMAINS.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
}

export function shouldRegisterServiceWorker(input: {
  prod: boolean;
  inIframe: boolean;
  hostname: string;
  search: string;
}): boolean {
  if (!input.prod || input.inIframe) return false;
  if (isPreviewHost(input.hostname)) return false;
  if (new URLSearchParams(input.search).get("sw") === "off") return false;
  return true;
}

async function unregisterAppWorkers(): Promise<void> {
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.allSettled(
    registrations
      .filter((registration) => {
        const url =
          registration.active?.scriptURL ??
          registration.waiting?.scriptURL ??
          registration.installing?.scriptURL ??
          "";
        return url !== "" && new URL(url).pathname === SW_PATH;
      })
      .map((registration) => registration.unregister()),
  );
}

/** The worker only keeps pages loaded after it took control, so the pages the
 * app needs offline are stored here, refreshed on every online visit. */
async function storeOfflinePages(registration: ServiceWorkerRegistration): Promise<void> {
  if (!navigator.onLine) return;
  const cache = await caches.open(`workbox-runtime-${registration.scope}`);
  const paths = new Set<string>([...OFFLINE_PAGES, window.location.pathname]);
  // Web fonts loaded before the worker took over: ask again so they are kept.
  const fonts = performance
    .getEntriesByType("resource")
    .map((entry) => entry.name)
    .filter((url) => /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url));
  void Promise.allSettled(fonts.map((url) => fetch(url, { mode: "cors" })));

  await Promise.allSettled(
    [...paths]
      .filter((path) => !path.startsWith("/~oauth") && !path.startsWith("/admin"))
      .map(async (path) => {
        const response = await fetch(path, { credentials: "same-origin" });
        if (response.ok && !response.redirected) await cache.put(path, response);
      }),
  );
}

/** Resolves once the worker answers this page's requests (or gives up). */
function waitForControl(): Promise<boolean> {
  if (navigator.serviceWorker.controller) return Promise.resolve(true);
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(false), 10_000);
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      () => {
        window.clearTimeout(timer);
        resolve(true);
      },
      { once: true },
    );
  });
}

/** Returns true when the offline worker is running and serving this page. */
export async function registerServiceWorker(): Promise<boolean> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return false;

  let inIframe = true;
  try {
    inIframe = window.self !== window.top;
  } catch {
    inIframe = true;
  }

  const allowed = shouldRegisterServiceWorker({
    prod: import.meta.env.PROD,
    inIframe,
    hostname: window.location.hostname,
    search: window.location.search,
  });

  try {
    if (!allowed) {
      await unregisterAppWorkers();
      return false;
    }
    const registration = await navigator.serviceWorker.register(SW_PATH, { scope: "/" });
    await navigator.serviceWorker.ready;
    const controlled = await waitForControl();
    await storeOfflinePages(registration);
    return controlled;
  } catch {
    /* offline support is an enhancement; the app works online without it */
    return false;
  }
}
