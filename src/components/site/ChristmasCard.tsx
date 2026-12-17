import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { useCatalogCollections } from "@/lib/content/catalog";
import { publicContent } from "@/lib/content/public-repository";
import { journeyApi, journeyQueryKeys } from "@/lib/journey/api";
import {
  CHRISTMAS_COLLECTION_SLUG,
  christmasStep,
  isChristmasSeason,
} from "@/lib/seasonal/christmas";

/** Star of Bethlehem — the one seasonal ornament the card carries. */
function Star({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 1.5c.5 5.2 1.6 8.4 4.2 9.3 1.4.5 3.4.9 6.3 1.2-2.9.3-4.9.7-6.3 1.2-2.6.9-3.7 4.1-4.2 9.3-.5-5.2-1.6-8.4-4.2-9.3-1.4-.5-3.4-.9-6.3-1.2 2.9-.3 4.9-.7 6.3-1.2 2.6-.9 3.7-4.1 4.2-9.3Z" />
    </svg>
  );
}

/**
 * A quiet seasonal card on the reader's home: the seven-day Christmas journey
 * and the reader's own place in it. Shown only in season and only while the
 * collection is published; progress is the reader's real completions.
 */
export function ChristmasCard() {
  const { t, locale } = useI18n();
  const user = useCurrentUser();
  // The season depends on the reader's clock, so it is decided after mount.
  const [inSeason, setInSeason] = useState(false);
  useEffect(() => setInSeason(isChristmasSeason(new Date())), []);

  const catalog = useCatalogCollections();
  const collection = (catalog.data ?? []).find((c) => c.slug === CHRISTMAS_COLLECTION_SLUG);
  const collectionId = collection?.id ?? "";
  const userId = user.userId ?? "anonymous";
  const enabled = inSeason && Boolean(collectionId) && isSupabaseConfigured();

  const journeys = useQuery({
    queryKey: ["catalog", "collection-journeys", collectionId, locale],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: () => publicContent.getJourneysForCollection(collectionId, locale),
  });
  const completedIds = useQuery({
    queryKey: [...journeyQueryKeys.all(userId), "completed-journeys"],
    enabled: enabled && Boolean(user.userId),
    staleTime: 60_000,
    queryFn: () => journeyApi.completedJourneyIds(user.userId!),
  });

  if (!inSeason || !collection || !journeys.data || journeys.data.length === 0) return null;
  if (user.userId && !completedIds.data) return null;

  const step = christmasStep(journeys.data, new Set(completedIds.data ?? []));
  const dayLabel = t("xmas.day")
    .replace("{n}", String(step.day))
    .replace("{total}", String(step.total));
  const cardClass =
    "group flex items-center gap-3 rounded-2xl border p-4 sm:gap-4 sm:p-5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)] md:p-6 border-[color:color-mix(in_oklab,var(--sage)_45%,var(--border))] bg-[color:color-mix(in_oklab,var(--sage)_10%,var(--card))] hover:border-[color:var(--gold)]";

  const body = (
    <>
      <span
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
        style={{ background: "color-mix(in oklab, var(--gold) 16%, transparent)" }}
      >
        <Star className="h-5 w-5 text-[color:var(--gold)]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs uppercase tracking-widest" style={{ color: "var(--walnut)" }}>
          {t("xmas.eyebrow")}
          <span className="whitespace-nowrap"> · {step.next ? dayLabel : t("xmas.complete")}</span>
        </p>
        <p className="mt-1 line-clamp-2 font-serif text-xl leading-snug md:text-2xl">
          {step.next ? step.next.title : collection.title}
        </p>
        <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
          {journeys.data.map((journey, i) => (
            <span
              key={journey.id}
              className="h-1.5 flex-1 rounded-full"
              style={{
                background: i < step.completed ? "var(--gold)" : "color-mix(in oklab, var(--sage) 28%, transparent)",
              }}
            />
          ))}
        </div>
        <p className="sr-only">
          {t("app.continue.progress")
            .replace("{done}", String(step.completed))
            .replace("{total}", String(step.total))}
        </p>
      </div>
      <span className="hidden shrink-0 items-center gap-1.5 text-sm font-medium sm:inline-flex" style={{ color: "var(--walnut)" }}>
        {step.next ? (step.completed > 0 ? t("app.continue.cta") : t("xmas.start")) : t("xmas.revisit")}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
      <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground sm:hidden" aria-hidden="true" />
    </>
  );

  return (
    <section aria-label={t("xmas.eyebrow")}>
      {step.next ? (
        <Link to="/today" search={{ journey: step.next.slug }} className={cardClass}>
          {body}
        </Link>
      ) : (
        <Link to="/collections/$slug" params={{ slug: collection.slug }} className={cardClass}>
          {body}
        </Link>
      )}
    </section>
  );
}
