import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { CollectionCard } from "@/components/site/CollectionCard";
import { useI18n } from "@/lib/i18n";
import type { useContinue } from "@/lib/journey/useContinue";

/**
 * "Continue" on the reader's home. Resumes the most recent unfinished
 * collection at its next journey; other started collections follow with their
 * real progress. A reader with nothing in progress sees an invitation instead.
 */
export function ContinueSection({ resume }: { resume: ReturnType<typeof useContinue> }) {
  const { t } = useI18n();
  const { current, others, loading } = resume;

  if (loading) {
    return (
      <div
        aria-busy="true"
        className="mt-6 h-40 animate-pulse rounded-2xl border border-border bg-[color:color-mix(in_oklab,var(--parchment)_45%,var(--card))]"
      />
    );
  }

  if (!current) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-border bg-card p-6 md:p-8">
        <p className="font-serif text-xl">{t("app.continue.emptyTitle")}</p>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
          {t("app.continue.emptyBody")}
        </p>
        <Button
          asChild
          variant="editorialOutline"
          className="mt-5 h-11 w-full px-6 text-[15px] sm:w-auto"
        >
          <Link to="/collections">{t("app.continue.emptyCta")}</Link>
        </Button>
      </div>
    );
  }

  const pct = Math.round(current.fraction * 100);
  const progressLabel = t("app.continue.progress")
    .replace("{done}", String(current.completed))
    .replace("{total}", String(current.total));

  return (
    <>
      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card sm:grid sm:grid-cols-[180px_minmax(0,1fr)]">
        {current.collection.image && (
          <img
            src={current.collection.image}
            alt=""
            loading="lazy"
            className="h-32 w-full object-cover sm:h-full"
          />
        )}
        <div className="min-w-0 p-6 md:p-8">
          <p className="truncate text-xs uppercase tracking-widest" style={{ color: "var(--walnut)" }}>
            {current.collection.title}
          </p>
          {current.nextLoading ? (
            <div className="mt-3 h-7 w-2/3 animate-pulse rounded bg-secondary" />
          ) : current.next ? (
            <>
              <p className="mt-3 text-xs text-muted-foreground">{t("app.continue.next")}</p>
              <h3 className="mt-1 font-serif text-2xl md:text-3xl">{current.next.title}</h3>
            </>
          ) : null}
          <div className="mt-5">
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              aria-label={progressLabel}
              className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
            >
              <div
                className="h-full rounded-full"
                style={{ width: `${pct}%`, background: "var(--gold)" }}
              />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{progressLabel}</p>
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            {current.next ? (
              <Button
                asChild
                size="lg"
                variant="editorial"
                className="h-12 w-full px-6 text-[15px] sm:w-auto sm:min-w-[180px]"
              >
                <Link to="/today" search={{ journey: current.next.slug }}>
                  {t("app.continue.cta")}
                </Link>
              </Button>
            ) : null}
            <Button
              asChild
              size="lg"
              variant="editorialOutline"
              className="h-12 w-full px-6 text-[15px] sm:w-auto"
            >
              <Link to="/collections/$slug" params={{ slug: current.collection.slug }}>
                {t("app.continue.viewCollection")}
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {others.length > 0 && (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((item) => (
            <CollectionCard
              key={item.collection.slug}
              c={{ ...item.collection, progress: item.fraction }}
            />
          ))}
        </div>
      )}
    </>
  );
}
