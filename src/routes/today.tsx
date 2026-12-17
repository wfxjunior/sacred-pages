import { createFileRoute, Link } from "@tanstack/react-router";
import { RequireAuth, PRIVATE_ROUTE_META } from "@/components/site/RequireAuth";
import { AppShell } from "@/components/site/AppShell";
import { WordSearch } from "@/components/site/WordSearch";
import { usePreferences } from "@/lib/preferences";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { dayVariant, useTodayContent, useTodayLoading } from "@/lib/content/today";
import { dateKey } from "@/lib/content/word-history";
import { RESUME_KEY, parseResume, type PuzzleResume } from "@/lib/puzzle/resume-session";
import { JourneyThemePicker } from "@/components/site/JourneyThemePicker";
import { useI18n } from "@/lib/i18n";
import { journeyApi } from "@/lib/journey/api";
import { encouragementKey } from "@/lib/journey/consistency";
import { useConsistency, useJourneyCompletionRecorder } from "@/lib/journey/hooks";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { toast } from "sonner";
import {
  CheckCircle2,
  HelpCircle,
  X,
  Lightbulb,
  Compass,
  Type,
  Eye,
  ChevronRight,
  Maximize2,
  Minimize2,
} from "lucide-react";
import {
  gameActionsClass,
  gameActionPrimaryClass,
  gameActionSecondaryClass,
} from "@/components/games/controlStyles";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { Library, RefreshCw } from "lucide-react";
import { useDragDismiss } from "@/lib/mobile/useDragDismiss";

const todaySearchSchema = z.object({
  journey: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/today")({
  validateSearch: (input: Record<string, unknown>) => todaySearchSchema.parse(input),
  head: () => ({
    meta: [
      PRIVATE_ROUTE_META,
      { title: "Today's Journey — Lumena" },
      {
        name: "description",
        content:
          "A quiet daily journey through Scripture with a devotional, word search, reflection and prayer.",
      },
      { property: "og:title", content: "Today's Journey — Lumena" },
      {
        property: "og:description",
        content: "A daily Bible journey with devotional, word search, reflection and prayer.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  // Playing needs an account: visitors are sent to sign in and brought back.
  component: () => (
    <RequireAuth>
      <Today />
    </RequireAuth>
  ),
});

function Today() {
  const { t, locale } = useI18n();
  // The reader's saved difficulty is the starting point; changing it here is a
  // per-visit override and does not rewrite the preference.
  const { prefs } = usePreferences();
  const [difficulty, setDifficulty] = useState<"gentle" | "balanced" | "challenging" | "expert">(
    prefs.difficulty,
  );
  const [difficultyTouched, setDifficultyTouched] = useState(false);

  useEffect(() => {
    if (difficultyTouched) return;
    setDifficulty(prefs.difficulty);
  }, [prefs.difficulty, difficultyTouched]);

  const chooseDifficulty = (value: typeof difficulty) => {
    setDifficultyTouched(true);
    setDifficulty(value);
  };
  // The draw rotates daily on its own; every load advances a persisted counter
  // so the pool is recomputed instead of replaying the same list, and a shuffle
  // bumps it again for a fresh set right away.
  const [wordVariant, setWordVariant] = useState(() => dayVariant());
  // Full regeneration: brand-new draw + brand-new grid, with no carry-over of
  // found words, timer or saved progress from the previous puzzle.
  const [puzzleSession, setPuzzleSession] = useState("s0");
  // The words of a puzzle the reader left unfinished, for the difficulty it
  // was played on: coming back reopens that puzzle instead of a new draw.
  const [pinned, setPinned] = useState<{ difficulty: string; words: string[] } | null>(null);
  const journeyKeyRef = useRef("daily");
  const forgetResume = () => {
    setPinned(null);
    try {
      window.localStorage.removeItem(RESUME_KEY);
    } catch {
      /* storage unavailable */
    }
  };
  const regenerate = () => {
    forgetResume();
    setWordVariant((v) => v + 1 + Math.floor(Math.random() * 997));
    setPuzzleSession(`s${Date.now().toString(36)}`);
  };
  useEffect(() => {
    // Runs after hydration (SSR renders the daily draw) to avoid a mismatch.
    const journeyKey = new URLSearchParams(window.location.search).get("journey") ?? "daily";
    journeyKeyRef.current = journeyKey;
    let resume: PuzzleResume | null = null;
    try {
      resume = parseResume(window.localStorage.getItem(RESUME_KEY), {
        day: dateKey(),
        journey: journeyKey,
      });
    } catch {
      resume = null;
    }
    const level = resume?.difficulty;
    if (
      resume &&
      (level === "gentle" || level === "balanced" || level === "challenging" || level === "expert")
    ) {
      // An unfinished puzzle from earlier today: same words, layout and finds.
      setDifficultyTouched(true);
      setDifficulty(level);
      setPinned({ difficulty: level, words: resume.words });
      setWordVariant(resume.variant);
      setPuzzleSession(resume.session);
      return;
    }
    let next = 1;
    try {
      const raw = Number(window.localStorage.getItem("lumena:wordVariant") ?? "0");
      next = (Number.isFinite(raw) ? raw : 0) + 1;
      window.localStorage.setItem("lumena:wordVariant", String(next));
    } catch {
      next = Math.floor(Math.random() * 1000) + 1;
    }
    setWordVariant(dayVariant() + next);
    // New layout on every load too, so a word never keeps the same cells.
    setPuzzleSession(`s${next}`);
  }, []);
  const TODAY = useTodayContent(
    difficulty,
    wordVariant,
    pinned?.difficulty === difficulty ? pinned.words : null,
  );
  // Which layout is on screen, so only one puzzle is mounted: two copies
  // sharing one save would overwrite each other's progress.
  const [wide, setWide] = useState<boolean | null>(null);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const todayWordsKey = TODAY.words.join(" ");
  const saveProgress = (found: number, total: number) => {
    if (found <= 0) return;
    try {
      if (found >= total) {
        window.localStorage.removeItem(RESUME_KEY);
        return;
      }
      const record: PuzzleResume = {
        day: dateKey(),
        journey: journeyKeyRef.current,
        session: puzzleSession,
        variant: wordVariant,
        difficulty,
        words: todayWordsKey.split(" "),
        found,
        total,
      };
      window.localStorage.setItem(RESUME_KEY, JSON.stringify(record));
    } catch {
      /* storage unavailable — the puzzle simply is not resumed */
    }
  };
  const loading = useTodayLoading();
  const [complete, setComplete] = useState(false);
  const [panelHidden, setPanelHidden] = useState(false);

  const sizes = { gentle: 12, balanced: 14, challenging: 16, expert: 18 } as const;

  // Recording the finished journey is what turns today into a real active day
  // (streak, milestones, history) — fire-and-forget, never blocks the moment.
  const recordCompletion = useJourneyCompletionRecorder();
  const startedAtRef = useRef(Date.now());
  const finishToday = () => {
    recordCompletion({
      journeyId: TODAY.journeyId,
      collectionId: TODAY.collectionId,
      languageCode: locale,
      difficulty,
      elapsedMs: Date.now() - startedAtRef.current,
    });
    forgetResume();
    setComplete(true);
  };

  if (complete) {
    return (
      <Completion
        onReset={() => setComplete(false)}
        onNext={() => {
          regenerate();
          setComplete(false);
        }}
      />
    );
  }
  if (loading) return <TodaySkeleton />;

  return (
    <AppShell mainClassName="px-0 pt-0 md:px-10 md:py-6">
      {/* Desktop layout */}
      <div className="mx-auto hidden w-full max-w-[1360px] md:flex md:h-[calc(100dvh-3rem)] md:min-h-[680px] md:flex-col md:gap-6 md:overflow-hidden">
        {/* Header — title, reference, difficulty and reading time only (max 96px) */}
        <header className="flex flex-none flex-wrap items-center justify-between gap-x-6 gap-y-3 py-1">
          <div className="min-w-0 flex-1 basis-[220px]">
            <p
              className="text-[11px] uppercase tracking-[0.22em]"
              style={{ color: "var(--walnut)" }}
            >
              {TODAY.reference}
            </p>
            <h1 className="mt-0.5 truncate font-serif text-lg leading-snug lg:text-xl">
              {TODAY.title}
            </h1>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {t("today.duration")} · {t(`diff.${difficulty}`)} · {TODAY.words.length}{" "}
              {t(TODAY.words.length === 1 ? "today.word" : "today.words")}
            </p>
          </div>
          <div className="flex w-full min-w-0 flex-wrap items-center justify-end gap-1.5 rounded-2xl border border-border bg-card p-1 lg:w-auto lg:flex-nowrap lg:rounded-full">
            <DifficultyPicker value={difficulty} onChange={chooseDifficulty} variant="segmented" />
            <span className="mx-0.5 hidden h-5 w-px bg-border sm:block" aria-hidden />
            <HelpMenu />
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="h-11 w-11 rounded-full sm:h-8 sm:w-8"
              title={t("nav.collections")}
            >
              <Link to="/collections" aria-label={t("nav.collections")}>
                <Library className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              onClick={finishToday}
              variant="ghost"
              size="icon"
              className="h-11 w-11 rounded-full sm:h-8 sm:w-8"
              title={t("complete.markDone")}
              aria-label={t("complete.markDone")}
            >
              <CheckCircle2 className="h-4 w-4" />
            </Button>
            <Button
              onClick={regenerate}
              variant="ghost"
              size="icon"
              className="h-11 w-11 rounded-full sm:h-8 sm:w-8"
              title={t("wordsearch.regenerate")}
              aria-label={t("wordsearch.regenerate")}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <span className="mx-0.5 hidden h-5 w-px bg-border sm:block" aria-hidden />
            <JourneyThemePicker />
          </div>
        </header>

        {/* Reading spread — puzzle as the hero, scripture panel beside it */}
        <div
          className={`grid min-h-0 flex-1 gap-5 xl:gap-6 2xl:gap-8 ${
            panelHidden
              ? "xl:grid-cols-1"
              : "xl:grid-cols-[minmax(0,1fr)_minmax(320px,360px)] 2xl:grid-cols-[minmax(0,1fr)_minmax(430px,520px)]"
          }`}
        >
          <div className="flex min-h-0 min-w-0 justify-center overflow-y-auto">
            {wide !== false && (
            <WordSearch
              key={`${puzzleSession}:${difficulty}`}
              onProgress={saveProgress}
              words={TODAY.words}
              size={sizes[difficulty]}
              stacked
              journeyLabel={TODAY.title}
              onShuffleWords={regenerate}
              onComplete={finishToday}
              sessionKey={puzzleSession}
              reference={TODAY.reference}
              devotional={TODAY.devotional}
              prayer={TODAY.prayer}
            />
            )}
          </div>

          {panelHidden ? (
            <button
              type="button"
              onClick={() => setPanelHidden(false)}
              className="fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground shadow-[0_10px_30px_-18px_rgba(43,43,43,0.6)] transition hover:border-[color:var(--gold)] hover:text-foreground xl:inline-flex"
            >
              <ChevronRight className="h-3.5 w-3.5 rotate-180" />
              {t("today.showPanel")}
            </button>
          ) : (
            <div className="hidden min-h-0 xl:flex xl:min-h-0 xl:flex-col">
              <DevotionalPanel onHide={() => setPanelHidden(true)} />
            </div>
          )}
        </div>


        <div className="flex-none xl:hidden">
          <DevotionalDock />
        </div>
      </div>

      {/* Mobile full-bleed layout */}
      <div className="flex min-h-[100dvh] flex-col md:hidden">
        <MobileHeader
          wordCount={TODAY.words.length}
          difficultyLabel={t(`diff.${difficulty}`)}
          onComplete={finishToday}
        />

        <div className="flex flex-none flex-col gap-2 px-4 py-2">
          <DifficultyPicker value={difficulty} onChange={chooseDifficulty} compact />
          <Button onClick={regenerate} variant="outline" size="sm" className="h-11 w-full sm:h-9">
            <RefreshCw className="mr-1.5 h-4 w-4" /> {t("wordsearch.regenerate")}
          </Button>
        </div>

        <div className="min-h-0 flex-1 px-2 pb-2">
          {wide !== true && (
          <WordSearch
            key={`${puzzleSession}:${difficulty}`}
            onProgress={saveProgress}
            words={TODAY.words}
            size={sizes[difficulty]}
            fullBleed
            journeyLabel={TODAY.title}
            onShuffleWords={regenerate}
            onComplete={finishToday}
            sessionKey={puzzleSession}
            reference={TODAY.reference}
            devotional={TODAY.devotional}
            prayer={TODAY.prayer}
          />
          )}
        </div>

        <MobileContentSheet />
      </div>
    </AppShell>
  );
}

function MobileHeader({
  wordCount,
  difficultyLabel,
  onComplete,
}: {
  wordCount: number;
  difficultyLabel: string;
  onComplete: () => void;
}) {
  const TODAY = useTodayContent();
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3">
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-[0.18em]" style={{ color: "var(--walnut)" }}>
          {TODAY.reference}
        </p>
        <p className="mt-0.5 truncate font-serif text-lg leading-tight">{TODAY.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {wordCount} {t(wordCount === 1 ? "today.word" : "today.words")} · {difficultyLabel}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <JourneyThemePicker compact />
        <HelpMenu />
        <Button
          onClick={onComplete}
          variant="outline"
          size="icon"
          className="h-11 w-11 sm:h-9 sm:w-9"
          aria-label={t("complete.markDone")}
          title={t("complete.markDone")}
        >
          <CheckCircle2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function TodaySkeleton() {
  return (
    <AppShell mainClassName="px-0 pt-0 md:px-10 md:py-12">
      <div className="mx-auto max-w-6xl animate-pulse space-y-8 px-4 py-6 md:px-0 md:py-0">
        <div className="space-y-3">
          <div className="h-3 w-28 rounded bg-foreground/10" />
          <div className="h-8 w-72 max-w-full rounded bg-foreground/10" />
          <div className="h-3 w-44 rounded bg-foreground/10" />
        </div>
        <div className="grid gap-2 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-16 rounded-lg bg-foreground/5" />
          ))}
        </div>
        <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr]">
          <div className="aspect-square w-full rounded-xl bg-foreground/5" />
          <div className="h-80 rounded-xl bg-foreground/5" />
        </div>
      </div>
    </AppShell>
  );
}

function MobileContentSheet() {
  const TODAY = useTodayContent();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <div className="flex-none px-3 pb-3 md:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          className="flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-medium outline-none transition-transform active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-offset-2"
          style={{
            background: "var(--gold)",
            color: "var(--ivory)",
            ["--tw-ring-color" as string]: "var(--walnut)",
            boxShadow: "0 10px 28px -12px rgba(43,43,43,0.35)",
          }}
        >
          {t("journey.devotional")}
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="today-sheet-title"
        >
          <div
            className="absolute inset-0 bg-ink/20 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            className="relative w-full overflow-hidden rounded-t-[2.5rem] bg-[var(--ivory)] shadow-2xl animate-[slide-up_0.35s_cubic-bezier(0.22,1,0.36,1)_forwards]"
            style={{ maxHeight: "90vh", boxShadow: "0 -20px 60px -20px rgba(43,43,43,0.25)" }}
          >
            <div className="flex justify-center px-5 pt-4">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-1.5 w-14 rounded-full bg-ink/15 transition-colors hover:bg-ink/25"
                aria-label="Close"
              />
            </div>
            <div className="max-h-[90vh] overflow-y-auto px-6 pb-8 pt-2">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p
                    className="text-[10px] uppercase tracking-[0.2em]"
                    style={{ color: "var(--gold)" }}
                  >
                    {TODAY.reference}
                  </p>
                  <h2 id="today-sheet-title" className="mt-1 font-serif text-2xl leading-tight">
                    {t("today.title")}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-ink/10 text-ink/60 hover:bg-ink/5 hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <JourneyTabs />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function JourneyTabs() {
  return <JourneyTabsContent />;
}

function DevotionalPanel({ onHide }: { onHide?: () => void }) {
  const { t } = useI18n();
  const TODAY = useTodayContent();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded || typeof document === "undefined") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  const toggleClass =
    "inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground transition hover:border-[color:var(--gold)] hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]";

  return (
    <>
      <aside className="hidden min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-card lg:flex">
        <div className="flex flex-none items-center justify-between gap-3 border-b border-border/60 px-4 py-2.5">
          <p
            className="truncate text-[10px] font-semibold uppercase tracking-[0.24em]"
            style={{ color: "var(--walnut)" }}
          >
            {TODAY.reference}
          </p>
          <div className="flex flex-none items-center gap-1.5">
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className={toggleClass}
              title={t("wordsearch.expand")}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              {t("wordsearch.expand")}
            </button>
            {onHide && (
              <button
                type="button"
                onClick={onHide}
                className={`${toggleClass} px-2`}
                title={t("today.hidePanel")}
                aria-label={t("today.hidePanel")}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-hidden">
          <JourneyTabsContent />
        </div>
      </aside>

      {expanded && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[var(--ivory)] animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex flex-none items-center justify-between border-b border-border/60 px-6 py-3">
            <p
              className="text-[10px] font-semibold uppercase tracking-[0.24em]"
              style={{ color: "var(--walnut)" }}
            >
              {TODAY.reference}
            </p>
            <button type="button" onClick={() => setExpanded(false)} className={toggleClass}>
              <Minimize2 className="h-3.5 w-3.5" />
              {t("wordsearch.collapse")}
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-3xl px-2 pb-16 md:px-6">
              <JourneyTabsContent />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function DevotionalDock() {
  const { t } = useI18n();
  const TODAY = useTodayContent();
  const [expanded, setExpanded] = useState(false);
  const sheet = useDragDismiss(() => setExpanded(false));

  useEffect(() => {
    if (!expanded || typeof document === "undefined") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);

  const toggleClass =
    "inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground transition hover:border-[color:var(--gold)] hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]";

  return (
    <>
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="group flex flex-none items-center gap-4 rounded-xl border border-border bg-card px-5 py-3 text-left transition hover:border-[color:var(--gold)] hover:shadow-[0_8px_24px_-16px_rgba(43,43,43,0.5)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]"
      >
        <div className="min-w-0 flex-1">
          <p
            className="text-[10px] font-semibold uppercase tracking-[0.24em]"
            style={{ color: "var(--walnut)" }}
          >
            {TODAY.reference}
          </p>
          <p className="mt-0.5 truncate font-serif text-base text-foreground">
            {t("journey.devotional")} · {t("journey.scripture")} · {t("journey.reflection")} ·{" "}
            {t("journey.prayer")}
          </p>
        </div>
        <span className={`${toggleClass} pointer-events-none`}>
          <Maximize2 className="h-3.5 w-3.5" />
          {t("wordsearch.expand")}
        </span>
      </button>

      {expanded && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[var(--ivory)] animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          style={{
            transform: sheet.offset ? `translateY(${sheet.offset}px)` : undefined,
            transition: sheet.dragging ? "none" : "transform 220ms cubic-bezier(0.22,0.61,0.36,1)",
          }}
        >
          {/* Grab area: on a phone the panel behaves like a native sheet —
              pull it down and it closes. */}
          <div
            className="flex flex-none items-center justify-between border-b border-border/60 px-6 py-3"
            {...sheet.handlers}
          >
            <span
              aria-hidden
              className="h-1 w-10 rounded-full bg-border md:invisible"
            />
            <button type="button" onClick={() => setExpanded(false)} className={toggleClass}>
              <Minimize2 className="h-3.5 w-3.5" />
              {t("wordsearch.collapse")}
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-3xl px-2 pb-16 md:px-6">
              <JourneyTabsContent />
            </div>
          </div>
        </div>
      )}

    </>
  );
}

function JourneyTabsContent() {
  const TODAY = useTodayContent();
  const { t } = useI18n();
  return (
    <Tabs defaultValue="devotional" className="flex h-full w-full flex-col">
      {/* The day's theme, set in a handwritten hand — the one script note in
          the interface, as on the title line of a printed devotional page. */}
      <header className="flex-none px-5 pt-5 text-center md:px-8 md:pt-6">
        <p
          className="text-[10px] font-semibold uppercase tracking-[0.28em]"
          style={{ color: "var(--walnut)" }}
        >
          {TODAY.reference}
        </p>
        <h2 className="font-hand mt-1 text-[30px] leading-tight text-foreground md:text-[36px]">
          {TODAY.title}
        </h2>
        <span
          aria-hidden
          className="mx-auto mt-2 block h-px w-10"
          style={{ background: "var(--gold)" }}
        />
      </header>

      {/* The verse stays pinned: it is the anchor of the whole page, and it
          keeps the panel from opening on an empty stretch of paper. */}
      <blockquote
        className="mx-5 mt-4 flex-none rounded-lg border-l-2 bg-secondary/40 px-4 py-3 font-serif text-base leading-relaxed md:mx-8"
        style={{ borderColor: "var(--gold)" }}
      >
        "{TODAY.scripture}"
      </blockquote>

      <TabsList className="mt-4 grid w-full flex-none grid-cols-3 rounded-none border-b border-border bg-transparent p-0">
        {[
          ["devotional", t("journey.devotional")],
          ["reflection", t("journey.reflection")],
          ["prayer", t("journey.prayer")],
        ].map(([k, l]) => (
          <TabsTrigger
            key={k}
            value={k}
            className="rounded-none border-b-2 border-transparent bg-transparent py-3 text-[11px] data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none md:text-sm"
          >
            {l}
          </TabsTrigger>
        ))}
      </TabsList>
      <div className="min-h-0 flex-1 overflow-y-auto p-5 md:p-7">
        <TabsContent value="devotional" className="mt-0">
          <p
            className="text-[10px] font-semibold uppercase tracking-[0.24em]"
            style={{ color: "var(--walnut)" }}
          >
            {t("journey.story")}
          </p>
          <div className="mt-3 space-y-4 font-serif text-[15px] leading-[1.85] text-foreground/90 md:text-[17px] md:leading-[1.9]">
            {(TODAY.devotional || "")
              .split(/\n{1,}/)
              .map((p) => p.trim())
              .filter(Boolean)
              .map((paragraph, i) => (
                <p
                  key={i}
                  className={
                    i === 0
                      ? "first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-[46px] first-letter:leading-[0.85] first-letter:text-[color:var(--walnut)]"
                      : undefined
                  }
                >
                  {paragraph}
                </p>
              ))}
          </div>
        </TabsContent>
        <TabsContent value="reflection" className="mt-0 flex h-full flex-col gap-4">
          <p className="font-serif text-[15px] leading-[1.85] text-foreground/90 md:text-[17px]">
            {TODAY.reflection}
          </p>
          <textarea
            placeholder={t("today.writeReflection")}
            className="min-h-32 w-full flex-1 rounded-md border border-border bg-background p-3 text-sm outline-none focus:border-primary"
          />
        </TabsContent>
        <TabsContent value="prayer" className="mt-0 font-serif text-[17px] leading-[1.9] md:text-lg">
          {TODAY.prayer}
        </TabsContent>
      </div>

    </Tabs>
  );
}

function DifficultyPicker({
  value,
  onChange,
  compact = false,
  variant = "cards",
}: {
  value: "gentle" | "balanced" | "challenging" | "expert";
  onChange: (v: "gentle" | "balanced" | "challenging" | "expert") => void;
  compact?: boolean;
  variant?: "cards" | "segmented";
}) {
  const { t } = useI18n();
  const opts = ["gentle", "balanced", "challenging", "expert"] as const;
  if (variant === "segmented") {
    return (
      <div className="grid w-full min-w-0 grid-cols-4 items-stretch gap-0.5 rounded-full border border-border bg-card p-0.5 md:inline-grid md:w-auto">
        {opts.map((o) => {
          const active = value === o;
          return (
            <button
              key={o}
              onClick={() => onChange(o)}
              aria-pressed={active}
              className={`min-w-0 truncate rounded-full px-2 py-1.5 text-center text-[11px] font-medium transition lg:px-3 lg:text-xs xl:min-w-[100px] ${
                active
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t(`diff.${o}`)}
            </button>
          );
        })}
      </div>
    );
  }
  if (compact) {
    return (
      <div className="grid w-full grid-cols-4 items-stretch gap-0.5 rounded-full border border-border bg-card p-0.5">
        {opts.map((o) => {
          const active = value === o;
          return (
            <button
              key={o}
              onClick={() => onChange(o)}
              aria-pressed={active}
              className={`flex min-h-11 w-full min-w-0 items-center justify-center rounded-full px-1 text-center text-[10px] font-semibold uppercase leading-none tracking-[0.06em] transition sm:min-h-8 ${
                active
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span className="truncate">{t(`diff.${o}`)}</span>
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 items-stretch gap-2 sm:grid-cols-4">
      {opts.map((o) => {
        const active = value === o;
        return (
          <button
            key={o}
            onClick={() => onChange(o)}
            className={`flex h-full min-w-0 flex-col rounded-lg border px-4 py-3 text-left transition ${
              active
                ? "border-primary bg-primary/5"
                : "border-border bg-card hover:border-primary/40"
            }`}
          >
            <p className="truncate text-sm font-medium">{t(`diff.${o}`)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t(`diff.${o}Desc`)}</p>
          </button>
        );
      })}
    </div>
  );
}

function HelpMenu() {
  const { t } = useI18n();
  const hints = [
    { icon: Type, label: t("help.revealLetter"), desc: t("help.revealLetterDesc") },
    { icon: Compass, label: t("help.showDirection"), desc: t("help.showDirectionDesc") },
    { icon: Eye, label: t("help.revealWord"), desc: t("help.revealWordDesc") },
  ];
  return (
    <AlertDialog>
      <Button variant="ghost" size="sm" asChild className="h-11 px-2 sm:h-9">
        <AlertDialogTrigger>
          <HelpCircle className="mr-1.5 h-4 w-4" />
          <span className="hidden sm:inline">{t("journey.help")}</span>
        </AlertDialogTrigger>
      </Button>
      <AlertDialogContent className="max-w-md gap-0 overflow-hidden rounded-2xl p-0">
        <AlertDialogHeader className="space-y-3 border-b border-border/60 px-6 pb-5 pt-6 text-center sm:text-center">
          <div
            className="mx-auto flex h-11 w-11 items-center justify-center rounded-full"
            style={{ background: "color-mix(in oklab, var(--gold) 16%, transparent)" }}
          >
            <Lightbulb className="h-5 w-5" style={{ color: "var(--gold)" }} />
          </div>
          <AlertDialogTitle className="text-xl leading-tight">
            {t("help.confirmTitle")}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm leading-relaxed text-muted-foreground">
            {t("help.confirmBody")}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="px-6 py-5">
          <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {t("help.gentle")}
          </p>
          <div className="grid gap-2">
            {hints.map(({ icon: Icon, label, desc }) => (
              <button
                key={label}
                className="group flex min-h-[72px] items-center gap-3 rounded-xl border border-border/70 bg-card px-3.5 py-3 text-left transition hover:border-primary/40 hover:bg-secondary/60"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground transition group-hover:text-foreground">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-tight">{label}</span>
                  <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-muted-foreground">
                    {desc}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/50 transition group-hover:translate-x-0.5 group-hover:text-muted-foreground" />
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-border/60 bg-secondary/30 px-6 py-5">
          <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {t("help.finalStep")}
          </p>
          <AlertDialogFooter className="flex-col gap-2 sm:flex-col sm:space-x-0">
            <AlertDialogAction className="w-full">{t("help.confirm")}</AlertDialogAction>
            <AlertDialogCancel className="mt-0 w-full border-0 bg-transparent shadow-none hover:bg-secondary">
              {t("help.cancel")}
            </AlertDialogCancel>
          </AlertDialogFooter>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function CompletionSeal() {
  return (
    <div className="mx-auto mb-8 grid h-24 w-24 place-items-center" aria-hidden>
      <div className="relative grid h-24 w-24 place-items-center">
        <span
          className="absolute inset-0 rounded-full"
          style={{ background: "color-mix(in oklab, var(--gold) 10%, transparent)" }}
        />
        <span
          className="absolute inset-[6px] rounded-full border"
          style={{ borderColor: "color-mix(in oklab, var(--gold) 45%, transparent)" }}
        />
        <span
          className="absolute inset-[13px] rounded-full border"
          style={{
            borderColor: "color-mix(in oklab, var(--gold) 70%, transparent)",
            background:
              "linear-gradient(145deg, color-mix(in oklab, var(--gold) 22%, transparent), transparent 65%)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.6)",
          }}
        />
        <svg
          viewBox="0 0 24 24"
          className="relative h-8 w-8"
          fill="none"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          stroke="var(--walnut)"
        >
          <path d="M20 6 9 17l-5-5" />
        </svg>
      </div>
    </div>
  );
}

function Completion({ onReset, onNext }: { onReset: () => void; onNext: () => void }) {
  const TODAY = useTodayContent();
  const { t, locale } = useI18n();
  const user = useCurrentUser();
  // Real consistency, freshly invalidated by the completion recorder — the
  // number the reader sees here is the day they just earned.
  const { summary, signedIn } = useConsistency();

  const share = async () => {
    const card = journeyApi.buildShareCard({
      journeyTitle: TODAY.title,
      scriptureReference: TODAY.reference || undefined,
      completionDate: new Date().toISOString().slice(0, 10),
      locale,
    });
    const text = `${card.journeyTitle}${card.scriptureReference ? ` — ${card.scriptureReference}` : ""}`;
    const url = typeof window !== "undefined" ? window.location.origin : "https://lumenadaily.com";
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: card.journeyTitle, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      toast(t("complete.shareCopied"));
    } catch {
      /* the reader closed the share sheet — not an error */
    }
  };

  const favorite = async () => {
    if (!user.userId || !TODAY.journeyId) return;
    try {
      const { favorited } = await journeyApi.toggleFavorite({
        userId: user.userId,
        entityType: "journey",
        entityId: TODAY.journeyId,
      });
      toast(favorited ? t("complete.favoriteSaved") : t("complete.favoriteRemoved"));
    } catch {
      toast(t("complete.favoriteError"));
    }
  };

  const canFavorite = Boolean(user.userId && TODAY.journeyId);

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl py-16 text-center">
        <CompletionSeal />
        <h1 className="font-serif text-4xl leading-tight">{t("complete.title")}</h1>
        <p className="mt-4 text-base text-muted-foreground">{t("complete.sub")}</p>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            {
              label: t("complete.words"),
              value: `${TODAY.words.length}/${TODAY.words.length}`,
            },
            {
              label: t("progress.currentStreak"),
              value: signedIn ? `${summary.currentRun} ${t("progress.streakUnit")}` : "—",
            },
            { label: t("complete.passage"), value: TODAY.reference },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-5">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">{s.label}</p>
              <p className="mt-2 font-serif text-xl">{s.value}</p>
            </div>
          ))}
        </div>

        {signedIn && (
          <p className="mt-4 text-sm" style={{ color: "var(--walnut)" }}>
            {t(encouragementKey(summary))}
          </p>
        )}

        <blockquote
          className="mt-10 border-l-2 pl-6 text-left font-serif text-lg italic leading-relaxed"
          style={{ borderColor: "var(--gold)" }}
        >
          "{TODAY.scripture}"
          <footer
            className="mt-2 text-xs not-italic uppercase tracking-widest"
            style={{ color: "var(--walnut)" }}
          >
            {TODAY.reference}
          </footer>
        </blockquote>

        <div className={`mt-10 ${gameActionsClass}`}>
          {canFavorite && (
            <Button
              variant="outline"
              onClick={favorite}
              className={gameActionSecondaryClass}
            >
              {t("complete.favorite")}
            </Button>
          )}
          <Button
            variant="outline"
            onClick={share}
            className={gameActionSecondaryClass}
          >
            {t("complete.share")}
          </Button>
          <Button asChild variant="outline" className={gameActionSecondaryClass}>
            <Link to="/collections">{t("complete.another")}</Link>
          </Button>
          <Button
            variant="ghost"
            onClick={onReset}
            className={gameActionSecondaryClass}
          >
            {t("ui.back")}
          </Button>
          <Button onClick={onNext} className={gameActionPrimaryClass}>
            {t("complete.nextPuzzle")}{" "}
            <ChevronRight className="ml-1.5 h-4 w-4" />
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
