import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import type { useContinue } from "@/lib/journey/useContinue";
import { homePrimaryAction } from "@/lib/journey/home-primary";
import type { TodayContentWithIdentity } from "@/lib/content/today";

/**
 * The personal home's single main card. A real unfinished collection resumes
 * at its next journey; otherwise Today's Journey is the primary invitation.
 */
export function ContinueSection({
  resume,
  today,
}: {
  resume: ReturnType<typeof useContinue>;
  today: TodayContentWithIdentity;
}) {
  const { t } = useI18n();
  const current = resume.current;
  const action = homePrimaryAction({
    loading: resume.loading,
    hasCurrent: Boolean(current),
    nextLoading: current?.nextLoading ?? false,
    hasNext: Boolean(current?.next),
  });

  if (action === "loading") {
    return (
      <section aria-label={t("app.continue")} aria-busy="true">
        <div className="h-[280px] animate-pulse rounded-2xl border border-border bg-card" />
      </section>
    );
  }

  if (action === "continue" && current) {
    const pct = Math.round(current.fraction * 100);
    const progressLabel = t("app.continue.progress")
      .replace("{done}", String(current.completed))
      .replace("{total}", String(current.total));

    return (
      <section aria-labelledby="home-continue-title">
        <div className="overflow-hidden rounded-2xl border border-border bg-card sm:grid sm:grid-cols-[190px_minmax(0,1fr)]">
          {current.collection.image && (
            <img
              src={current.collection.image}
              alt=""
              className="hidden h-full w-full object-cover sm:block"
            />
          )}
          <div className="min-w-0 p-5 md:p-7">
            <div className="flex min-w-0 items-center gap-3">
              {current.collection.image && (
                <img src={current.collection.image} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover sm:hidden" />
              )}
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground sm:text-[11px]">
                  {t("app.continue")}
                </p>
                <Link
                  to="/collections/$slug"
                  params={{ slug: current.collection.slug }}
                  title={t("app.continue.viewCollection")}
                  className="mt-1.5 inline-flex max-w-full items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground"
                >
                  <span className="truncate">{current.collection.title}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {current.nextLoading ? (
              <div className="mt-5 h-9 w-2/3 animate-pulse rounded bg-secondary" />
            ) : current.next ? (
              <>
                <p className="mt-4 text-xs text-muted-foreground">{t("app.continue.next")}</p>
                <h2 id="home-continue-title" className="mt-1 font-serif text-2xl leading-tight md:text-3xl">
                  {current.next.title}
                </h2>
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
                <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{progressLabel}</p>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              {current.next ? (
                <Button asChild size="lg" variant="editorial" className="h-12 w-full px-6 sm:w-auto sm:min-w-[170px]">
                  <Link to="/today" search={{ journey: current.next.slug }}>
                    {t("app.continue.cta")}
                    <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              ) : (
                <Button size="lg" variant="editorial" disabled className="h-12 w-full px-6 sm:w-auto sm:min-w-[170px]">
                  {t("ui.loading")}
                </Button>
              )}
              <Button asChild variant="ghost" className="h-11 w-full px-4 sm:w-auto">
                <Link to="/today">{t("app.home.todayAction")}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="home-today-title" className="rounded-2xl border border-border bg-card p-5 md:p-7">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        {t("today.title")}
      </p>
      <h2 id="home-today-title" className="mt-2 font-serif text-2xl leading-tight md:text-3xl">
        {today.title}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        {today.reference} · {t("today.duration")}
      </p>
      <p className="mt-4 line-clamp-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
        {today.devotional}
      </p>
      <Button asChild size="lg" variant="editorial" className="mt-6 h-12 w-full px-6 sm:w-auto sm:min-w-[180px]">
        <Link to="/today">
          {t("cta.begin")}
          <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
        </Link>
      </Button>
    </section>
  );
}
