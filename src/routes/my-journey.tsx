import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/site/AppShell";
import { PullToRefresh } from "@/components/site/PullToRefresh";
import { ContinueSection } from "@/components/site/ContinueSection";
import { ChristmasCard } from "@/components/site/ChristmasCard";
import { CatalogGrid } from "@/components/site/CatalogGrid";
import { RequireAuth, PRIVATE_ROUTE_META } from "@/components/site/RequireAuth";
import { useContinue } from "@/lib/journey/useContinue";
import { useTodayContent } from "@/lib/content/today";
import { useI18n } from "@/lib/i18n";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { useConsistency, useConsistencyWindow } from "@/lib/journey/hooks";
import { useDayPart } from "@/lib/time/useDayPart";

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
  const { summary, signedIn } = useConsistency();
  const week = useConsistencyWindow(7);
  const today = useTodayContent();
  const resume = useContinue();

  return (
    <AppShell>
      <PullToRefresh onRefresh={() => window.location.reload()}>
        <div className="mx-auto max-w-6xl space-y-8 md:space-y-10">
          <header>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              {t("nav.myJourney")}
            </p>
            <h1 className="mt-2 font-serif text-3xl leading-tight md:text-4xl">
              {firstName
                ? t(`app.greeting.user.${dayPart}`).replace("{name}", firstName)
                : t("app.greeting.user.anon")}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground md:text-base">{t("app.greeting.sub")}</p>
          </header>

          <ContinueSection resume={resume} today={today} />

          <ChristmasCard />

          <section aria-label={t("app.streak")}>
            <Link
              to="/progress"
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-5 rounded-2xl border border-border bg-card p-5 transition hover:border-primary/40 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring md:p-6"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  {t("app.streak")}
                </p>
                <p className="mt-2 font-serif text-3xl md:text-4xl">
                  {signedIn ? `${summary.currentRun} ${t("app.days")}` : "—"}
                </p>
                <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-foreground/80">
                  {t("app.viewProgress")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </p>
              </div>
              <div className="w-[132px] shrink-0 sm:w-[210px]">
                <p className="mb-2 text-right text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {t("app.week")}
                </p>
                <div className="grid grid-cols-7 gap-1.5" aria-hidden="true">
                  {week.window.map((day, i) => (
                    <span
                      key={day.date || i}
                      className="aspect-square rounded-xs"
                      style={{
                        background: day.active
                          ? "color-mix(in oklab, var(--primary) 52%, transparent)"
                          : "var(--secondary)",
                      }}
                    />
                  ))}
                </div>
              </div>
            </Link>
          </section>

          <section>
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-serif text-2xl">{t("app.recommended")}</h2>
              <Link to="/collections" className="shrink-0 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                {t("nav.collections")}
              </Link>
            </div>
            <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <CatalogGrid limit={3} excludeIds={resume.startedIds} className="contents" />
            </div>
          </section>
        </div>
      </PullToRefresh>
    </AppShell>
  );
}
