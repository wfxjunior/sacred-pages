import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/site/AppShell";
import { PullToRefresh } from "@/components/site/PullToRefresh";
import { HeroPreview } from "@/components/site/HeroPreview";
import { Button } from "@/components/ui/button";
import { RecentMilestones } from "@/components/site/RecentMilestones";
import { ContinueSection } from "@/components/site/ContinueSection";
import { ChristmasCard } from "@/components/site/ChristmasCard";
import { useContinue } from "@/lib/journey/useContinue";
import { useTodayContent } from "@/lib/content/today";
import { CatalogGrid } from "@/components/site/CatalogGrid";
import { useI18n } from "@/lib/i18n";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { useConsistency, useConsistencyWindow } from "@/lib/journey/hooks";
import { useDayPart } from "@/lib/time/useDayPart";
import { ArrowRight, Puzzle } from "lucide-react";
import { RequireAuth, PRIVATE_ROUTE_META } from "@/components/site/RequireAuth";

export const Route = createFileRoute("/my-journey")({
  head: () => ({
    meta: [
      { title: "My Journey — Lumena" },
      { name: "description", content: "Your personal home inside Scripture — today's journey, streak, and collections." },
      { property: "og:title", content: "My Journey — Lumena" },
      { property: "og:description", content: "Your personal Scripture home." },
      PRIVATE_ROUTE_META,
    ],
  }),
  component: () => (
    <RequireAuth>
      <MyJourney />
    </RequireAuth>
  ),
});

function MyJourney() {
  const { t } = useI18n();
  const user = useCurrentUser();
  const dayPart = useDayPart();
  const firstName = user.displayName?.trim().split(" ")[0] ?? "";
  // Real rhythm data — zeros when signed out, never sample numbers.
  const { summary, signedIn } = useConsistency();
  const week = useConsistencyWindow(7);
  // The same published journey the Today screen opens, in the reader's language.
  const TODAY = useTodayContent();
  const resume = useContinue();
  return (
    <AppShell>
      <PullToRefresh onRefresh={() => window.location.reload()}>
      <div className="space-y-12">
        <header>
          <p className="text-xs uppercase tracking-[0.2em]" style={{ color: "var(--walnut)" }}>
            {t(`app.greeting.${dayPart}`)}
          </p>
          <h1 className="mt-2 font-serif text-4xl md:text-5xl">
            {firstName
              ? t(`app.greeting.user.${dayPart}`).replace("{name}", firstName)
              : t("app.greeting.user.anon")}
          </h1>
          <p className="mt-3 text-muted-foreground">{t("app.greeting.sub")}</p>
        </header>

        <ChristmasCard />

        <section className="grid gap-8 lg:grid-cols-[1.15fr_1fr]">
          <div className="rounded-2xl border border-border bg-card p-6 md:p-8">
            <p className="text-xs uppercase tracking-widest" style={{ color: "var(--walnut)" }}>
              {t("today.title")}
            </p>
            <h2 className="mt-2 font-serif text-2xl md:text-3xl">{TODAY.title}</h2>
            <p className="mt-2 text-sm" style={{ color: "var(--walnut)" }}>
              {TODAY.reference} · {t("today.duration")}
            </p>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground line-clamp-3">
              {TODAY.devotional}
            </p>
            <div className="mt-6">
              <Button asChild size="lg" variant="editorial" className="h-12 w-full px-6 text-[15px] sm:w-auto sm:min-w-[180px]">
                <Link to="/today">{t("cta.begin")}</Link>
              </Button>
            </div>
          </div>
          <div className="grid gap-4">
            <Link
              to="/progress"
              className="group rounded-2xl border border-border bg-card p-6 transition hover:border-[color:var(--gold)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
            >
              <p className="text-xs uppercase tracking-widest text-muted-foreground">{t("app.streak")}</p>
              <p className="mt-2 font-serif text-4xl">
                {signedIn ? `${summary.currentRun} ${t("app.days")}` : "—"}
              </p>
              <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium" style={{ color: "var(--walnut)" }}>
                {t("app.viewProgress")}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </p>
            </Link>
            <div className="rounded-2xl border border-border bg-card p-6">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">{t("app.week")}</p>
              <div className="mt-4 grid grid-cols-7 gap-1.5">
                {week.window.map((day, i) => (
                  <div
                    key={day.date || i}
                    title={day.date || undefined}
                    className="aspect-square rounded-sm"
                    style={{ background: day.active ? "color-mix(in oklab, var(--gold) 45%, transparent)" : "var(--parchment)" }}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        <section>
          <Link
            to="/play"
            className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card p-6 transition hover:border-[color:var(--gold)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
          >
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-widest" style={{ color: "var(--walnut)" }}>
                {t("games.eyebrow")}
              </p>
              <p className="mt-1 font-serif text-2xl">{t("games.hub.title")}</p>
              <p className="mt-1 truncate text-sm text-muted-foreground">{t("games.hub.sub")}</p>
            </div>
            <span
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full"
              style={{ background: "color-mix(in oklab, var(--gold) 14%, transparent)" }}
            >
              <Puzzle className="h-5 w-5" style={{ color: "var(--gold)" }} aria-hidden="true" />
            </span>
          </Link>
        </section>

        <section>
          <h2 className="font-serif text-2xl">{t("app.continue")}</h2>
          <ContinueSection resume={resume} />
        </section>

        <section>
          <h2 className="font-serif text-2xl">{t("app.recommended")}</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <CatalogGrid limit={3} excludeIds={resume.startedIds} className="contents" />
          </div>
        </section>

        <section>
          <h2 className="font-serif text-2xl">{t("app.milestones")}</h2>
          <div className="mt-6 rounded-2xl border border-border bg-card px-6">
            <RecentMilestones rowClassName="py-4" />
          </div>
        </section>
      </div>
      </PullToRefresh>
    </AppShell>
  );
}
