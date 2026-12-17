import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { getSupabaseClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import {
  TOUR_START_EVENT,
  TOUR_STEPS,
  shouldStartTour,
  tourSeenKey,
  type TourTarget,
} from "@/lib/onboarding/tour";

type Box = { top: number; left: number; width: number; height: number };

/** The copy of a tagged element that is on screen right now (the phone bar
 * and the desktop menu both carry the same tag; only one is displayed). */
function visibleTarget(target: TourTarget): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`);
  for (const node of nodes) {
    if (node.getClientRects().length > 0) return node;
  }
  return null;
}

function measure(target: TourTarget | null): Box | null {
  if (!target) return null;
  const node = visibleTarget(target);
  if (!node) return null;
  node.scrollIntoView({ block: "nearest", inline: "nearest" });
  const r = node.getBoundingClientRect();
  const inView =
    r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
  if (!inView) return null;
  const pad = 6;
  return {
    top: Math.max(4, r.top - pad),
    left: Math.max(4, r.left - pad),
    width: Math.min(window.innerWidth - 8, r.width + pad * 2),
    height: r.height + pad * 2,
  };
}

/** A full-screen shape with a rectangular hole where the box is. */
function cutout(box: Box): string {
  const l = `${box.left}px`;
  const t = `${box.top}px`;
  const r = `${box.left + box.width}px`;
  const b = `${box.top + box.height}px`;
  return `polygon(0 0, 0 100%, ${l} 100%, ${l} ${t}, ${r} ${t}, ${r} ${b}, ${l} ${b}, ${l} 100%, 100% 100%, 100% 0)`;
}

/** Where the explanation card sits so it never covers what it points at. */
function cardPosition(box: Box | null): CSSProperties {
  if (!box) return { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const gap = 14;
  const lowerHalf = box.top + box.height / 2 > vh / 2;
  // Beside a side-menu item when there is room for the card.
  if (vw >= 768 && box.left + box.width + gap + 340 <= vw) {
    const left = box.left + box.width + gap;
    return lowerHalf
      ? { left, bottom: Math.max(16, vh - (box.top + box.height)) }
      : { left, top: Math.max(16, box.top) };
  }
  return lowerHalf
    ? { left: 12, right: 12, bottom: vh - box.top + gap }
    : { left: 12, right: 12, top: box.top + box.height + gap };
}

/**
 * First-visit guided tour of the personal area. Opens by itself once per
 * account, and again whenever the reader asks for it from the menu.
 */
export function GuidedTour() {
  const { t } = useI18n();
  const user = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const primaryRef = useRef<HTMLButtonElement | null>(null);
  const step = TOUR_STEPS[index] ?? TOUR_STEPS[0]!;
  const last = index >= TOUR_STEPS.length - 1;

  const start = useCallback(() => {
    setIndex(0);
    setOpen(true);
  }, []);

  // Open on request (the "replay" entries in the menus).
  useEffect(() => {
    window.addEventListener(TOUR_START_EVENT, start);
    return () => window.removeEventListener(TOUR_START_EVENT, start);
  }, [start]);

  // Open by itself the first time this account reaches the app.
  const userId = user.userId;
  useEffect(() => {
    if (user.loading || !userId) return;
    let cancelled = false;
    let seenOnDevice = false;
    try {
      seenOnDevice = window.localStorage.getItem(tourSeenKey(userId)) === "1";
    } catch {
      seenOnDevice = false;
    }
    if (seenOnDevice) return;
    void (async () => {
      const { data, error } = await getSupabaseClient()
        .from("profiles")
        .select("onboarded_at")
        .eq("id", userId)
        .maybeSingle();
      if (cancelled || error) return;
      const onboardedAt = (data?.onboarded_at as string | null | undefined) ?? null;
      if (shouldStartTour({ loading: false, userId, seenOnDevice, onboardedAt })) start();
    })();
    return () => {
      cancelled = true;
    };
  }, [user.loading, userId, start]);

  const finish = useCallback(() => {
    setOpen(false);
    if (!userId) return;
    try {
      window.localStorage.setItem(tourSeenKey(userId), "1");
    } catch {
      /* storage unavailable — the account flag below still applies */
    }
    void getSupabaseClient()
      .from("profiles")
      .update({ onboarded_at: new Date().toISOString() })
      .eq("id", userId)
      .is("onboarded_at", null)
      .then(() => undefined);
  }, [userId]);

  // Follow the highlighted element through steps, resizes and rotation.
  useLayoutEffect(() => {
    if (!open) return;
    const update = () => setBox(measure(step.target));
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, [open, step.target]);

  // The page behind stays still while the tour is open.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    if (open) primaryRef.current?.focus({ preventScroll: true });
  }, [open, index]);

  if (!open || typeof document === "undefined") return null;

  const next = () => (last ? finish() : setIndex((i) => i + 1));
  const back = () => setIndex((i) => Math.max(0, i - 1));

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      finish();
      return;
    }
    if (event.key === "ArrowRight") next();
    if (event.key === "ArrowLeft") back();
    if (event.key !== "Tab") return;
    const focusable = cardRef.current?.querySelectorAll<HTMLElement>("button");
    if (!focusable || focusable.length === 0) return;
    const first = focusable[0]!;
    const final = focusable[focusable.length - 1]!;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      final.focus();
    } else if (!event.shiftKey && document.activeElement === final) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[90]"
      role="dialog"
      aria-modal="true"
      aria-label={t("tour.label")}
      onKeyDown={onKeyDown}
    >
      {/* Dimmed page with a window cut out around the highlighted item. */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-[rgba(20,18,14,0.66)] transition-[clip-path] duration-300 motion-reduce:transition-none"
        style={box ? { clipPath: cutout(box) } : undefined}
      />
      {box && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-xl ring-2 ring-[color:var(--gold)] transition-all duration-300 motion-reduce:transition-none"
          style={box}
        />
      )}
      <div
        ref={cardRef}
        className="fixed max-w-[340px] rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-[0_24px_60px_-24px_rgba(0,0,0,0.55)] max-md:max-w-none"
        style={cardPosition(box)}
      >
        <p
          className="text-[11px] font-semibold uppercase tracking-[0.18em]"
          style={{ color: "var(--walnut)" }}
        >
          {t("tour.step")
            .replace("{n}", String(index + 1))
            .replace("{total}", String(TOUR_STEPS.length))}
        </p>
        <h2 className="mt-1.5 font-serif text-2xl leading-tight" aria-live="polite">
          {t(step.titleKey)}
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{t(step.bodyKey)}</p>
        <div className="mt-4 h-1 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
          <div
            className="h-full rounded-full transition-all duration-300 motion-reduce:transition-none"
            style={{
              width: `${((index + 1) / TOUR_STEPS.length) * 100}%`,
              background: "var(--gold)",
            }}
          />
        </div>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2">
          <button
            type="button"
            onClick={finish}
            className="min-h-11 justify-self-start rounded-full px-2 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {t("tour.skip")}
          </button>
          {index > 0 ? (
            <Button type="button" variant="ghost" onClick={back} className="h-11 rounded-full px-4">
              {t("tour.back")}
            </Button>
          ) : (
            <span />
          )}
          <Button ref={primaryRef} type="button" onClick={next} className="h-11 rounded-full px-5">
            {last ? t("tour.done") : t("tour.next")}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
