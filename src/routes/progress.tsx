import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Award,
  BookOpenCheck,
  Flame,
  HeartHandshake,
  Sprout,
  type LucideIcon,
} from "lucide-react";
import { AppShell } from "@/components/site/AppShell";
import { MilestoneCard } from "@/components/site/MilestoneCard";
import { RequireAuth, PRIVATE_ROUTE_META } from "@/components/site/RequireAuth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useI18n } from "@/lib/i18n";
import { useConsistency, useConsistencyWindow, useMilestones, useProgressStats, useTotalTime } from "@/lib/journey/hooks";
import type { LocalizedMilestone } from "@/lib/journey/services";
import type { Milestone } from "@/lib/mock/milestones";
import { formatDuration, groupByJourney, useBestTimes } from "@/lib/puzzle/best-times";

const PROGRESS_VIEWS = ["overview", "times", "milestones"] as const;
type ProgressView = (typeof PROGRESS_VIEWS)[number];

function safeProgressView(value: string | undefined): ProgressView {
  return PROGRESS_VIEWS.includes(value as ProgressView) ? (value as ProgressView) : "overview";
}

export const Route = createFileRoute("/progress")({
  validateSearch: (input: Record<string, unknown>) => ({
    ...(typeof input["view"] === "string" ? { view: input["view"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "My Progress — Lumena" },
      { name: "description", content: "A calm view of your consistency in Scripture." },
      { property: "og:title", content: "My Progress — Lumena" },
      { property: "og:description", content: "See your streak, journeys, and quiet milestones over time." },
      PRIVATE_ROUTE_META,
    ],
  }),
  component: () => (
    <RequireAuth>
      <ProgressPage />
    </RequireAuth>
  ),
});

function ProgressPage() {
  const { t, locale } = useI18n();
  const navigate = useNavigate({ from: "/progress" });
  const { view } = Route.useSearch();
  const activeView = safeProgressView(view);
  const { summary, signedIn } = useConsistency();
  const month = useConsistencyWindow(35);
  const stats = useProgressStats();
  const totalTime = useTotalTime();
  const { entries: bestTimes, loading: timesLoading } = useBestTimes();
  const { milestones, loading: milestonesLoading } = useMilestones();

  const perJourney = groupByJourney(bestTimes, t("profile.times.unnamed"));
  const cards = milestones.map((m) => toMilestoneCard(m, locale));
  const achieved = signedIn ? cards.filter((m) => m.achieved) : [];
  const upcoming = signedIn ? cards.filter((m) => !m.achieved).slice(0, 3) : [];
  const dash = (value: number | string) => (signedIn ? String(value) : "—");

  const overviewStats = [
    [t("progress.currentStreak"), signedIn ? `${summary.currentRun} ${t("progress.streakUnit")}` : "—"],
    [t("progress.longestStreak"), signedIn ? `${summary.longestRun} ${t("progress.streakUnit")}` : "—"],
    [t("progress.journeys"), dash(stats.journeysCompleted)],
    [t("progress.collections"), dash(stats.collectionsStarted)],
    [t("profile.stat.timeInJourneys"), signedIn && totalTime.totalMs > 0 ? formatTotalTime(totalTime.totalMs) : "—"],
  ];

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl">
        <header>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {t("progress.eyebrow")}
          </p>
          <h1 className="mt-2 font-serif text-3xl leading-tight md:text-4xl">{t("progress.title")}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
            {t("progress.sub")}
          </p>
        </header>

        <Tabs
          value={activeView}
          onValueChange={(next) => {
            void navigate({ to: ".", search: (prev) => ({ ...prev, view: next }) });
          }}
          className="mt-7"
        >
          <TabsList className="grid h-auto w-full grid-cols-3 rounded-xl border border-border/60 bg-card p-1">
            <TabsTrigger value="overview" className="min-h-11 rounded-lg px-2 text-xs sm:text-sm">
              {t("progress.tab.overview")}
            </TabsTrigger>
            <TabsTrigger value="times" className="min-h-11 rounded-lg px-2 text-xs sm:text-sm">
              {t("progress.tab.times")}
            </TabsTrigger>
            <TabsTrigger value="milestones" className="min-h-11 rounded-lg px-2 text-xs sm:text-sm">
              {t("progress.tab.milestones")}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-6 space-y-8">
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label={t("progress.tab.overview")}>
              {overviewStats.map(([label, value]) => (
                <div key={label} className="rounded-xl border border-border/60 bg-card p-4 md:p-5">
                  <p className="text-[10px] font-semibold uppercase leading-relaxed tracking-[0.14em] text-muted-foreground">
                    {label}
                  </p>
                  <p className="mt-2 font-serif text-2xl leading-tight tabular-nums md:text-3xl">{value}</p>
                </div>
              ))}
            </section>

            <section className="rounded-2xl border border-border/60 bg-card p-5 md:p-7">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-serif text-2xl">{t("progress.days")}</h2>
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {t("progress.thisMonth")}
                </span>
              </div>
              <div className="mx-auto mt-6 grid max-w-xl grid-cols-7 gap-2">
                {month.window.map((day, i) => (
                  <div
                    key={day.date || i}
                    title={day.date || undefined}
                    className="aspect-square rounded-md"
                    style={{
                      background: day.active
                        ? "color-mix(in oklab, var(--primary) 48%, transparent)"
                        : "var(--secondary)",
                    }}
                  />
                ))}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="times" className="mt-6">
            <SectionHeading eyebrow={t("profile.times.eyebrow")} title={t("profile.times.title")} />
            {timesLoading ? (
              <div className="mt-6 h-40 animate-pulse rounded-2xl border border-border/60 bg-card" aria-busy="true" />
            ) : perJourney.length === 0 ? (
              <p className="mt-5 rounded-2xl border border-dashed border-border/60 bg-card/50 p-6 text-sm text-muted-foreground">
                {t("profile.times.empty")}
              </p>
            ) : (
              <ul className="mt-6 divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/60 bg-card">
                {perJourney.map((row) => (
                  <li key={row.journey} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-4">
                    <div className="min-w-0">
                      <p className="truncate font-serif text-lg">{row.journey}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {row.completions} {t(row.completions === 1 ? "profile.times.completion" : "profile.times.completions")}
                        {row.lastTimeMs != null ? ` · ${t("profile.times.last")} ${formatDuration(row.lastTimeMs)}` : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-serif text-xl tabular-nums text-primary">{formatDuration(row.bestTimeMs)}</p>
                      <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        {t("profile.stat.bestTime")}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>

          <TabsContent value="milestones" className="mt-6 space-y-10">
            {milestonesLoading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="h-48 animate-pulse rounded-2xl border border-border/60 bg-card" />
                ))}
              </div>
            ) : (
              <>
                <section>
                  <SectionHeading eyebrow={t("profile.milestones")} title={t("progress.achieved")} />
                  {achieved.length === 0 ? (
                    <p className="mt-5 rounded-2xl border border-dashed border-border/60 bg-card/50 p-6 text-sm text-muted-foreground">
                      {t("app.milestones.empty")}
                    </p>
                  ) : (
                    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {achieved.map((m) => <MilestoneCard key={m.id} m={m} />)}
                    </div>
                  )}
                </section>
                <section>
                  <SectionHeading eyebrow={t("profile.ahead")} title={t("progress.upcoming")} />
                  {upcoming.length === 0 ? (
                    <p className="mt-5 text-sm text-muted-foreground">{t("progress.upcoming.empty")}</p>
                  ) : (
                    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {upcoming.map((m) => <MilestoneCard key={m.id} m={m} />)}
                    </div>
                  )}
                </section>
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}

const MILESTONE_ICONS: Record<string, LucideIcon> = {
  journey: BookOpenCheck,
  puzzle: Award,
  consistency: Flame,
  collection: BookOpenCheck,
  reflection: Sprout,
  prayer: HeartHandshake,
  discovery: Sprout,
};

const MILESTONE_ACCENTS: Record<string, string> = {
  journey: "var(--dusty-blue)",
  puzzle: "var(--gold)",
  consistency: "var(--gold)",
  collection: "var(--dusty-blue)",
  reflection: "var(--sage)",
  prayer: "var(--walnut)",
  discovery: "var(--sage)",
};

const MILESTONE_CATEGORY_LABEL: Record<string, Milestone["category"]> = {
  consistency: "Consistency",
  journey: "Journey Progress",
  puzzle: "Journey Progress",
  collection: "Journey Progress",
  prayer: "Shared Journey",
  reflection: "Personal Growth",
  discovery: "Personal Growth",
};

function toMilestoneCard(m: LocalizedMilestone, locale: string): Milestone {
  const category = m.definition.category;
  return {
    id: m.definition.id,
    title: m.title,
    description: m.description,
    category: MILESTONE_CATEGORY_LABEL[category] ?? "Personal Growth",
    icon: MILESTONE_ICONS[category] ?? Award,
    accent: MILESTONE_ACCENTS[category] ?? "var(--gold)",
    achieved: m.earned,
    date: m.earnedAt
      ? new Date(m.earnedAt).toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric" })
      : undefined,
  };
}

function formatTotalTime(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return "<1m";
  const hours = Math.floor(minutes / 60);
  if (hours < 1) return `${minutes}m`;
  return `${hours}h ${minutes % 60}m`;
}

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{eyebrow}</p>
      <h2 className="mt-1 font-serif text-2xl md:text-3xl">{title}</h2>
    </div>
  );
}
