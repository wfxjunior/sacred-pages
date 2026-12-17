import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowRight,
  BookOpenText,
  Check,
  Cross,
  Feather,
  HandHeart,
  Puzzle,
  Share2,
  Square,
  Volume2,
} from "lucide-react";
import { AppShell } from "@/components/site/AppShell";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useTodayContent, useTodayLoading } from "@/lib/content/today";
import { usePublishedJourneys } from "@/lib/content/catalog";

const devotionalSearchSchema = z.object({
  journey: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/devotional")({
  validateSearch: (input: Record<string, unknown>) => devotionalSearchSchema.parse(input),
  head: () => ({
    meta: [
      { title: "Daily Devotional — Lumena" },
      {
        name: "description",
        content:
          "A quiet daily devotional: the verse of the day, a short reading, a question to reflect on and a prayer.",
      },
      { property: "og:title", content: "Daily Devotional — Lumena" },
      {
        property: "og:description",
        content: "The verse of the day, a short reading, a reflection and a prayer.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Devotional,
});

const SPEECH_LANG = { en: "en-US", pt: "pt-BR", es: "es-ES" } as const;
const DATE_LANG = { en: "en-US", pt: "pt-BR", es: "es" } as const;

/** Local calendar day, so "Amen" is remembered per reading per day. */
function dayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function Devotional() {
  const { t, locale } = useI18n();
  const { journey } = Route.useSearch();
  const content = useTodayContent();
  const loading = useTodayLoading();
  const others = usePublishedJourneys(12);

  const paragraphs = useMemo(
    () =>
      content.devotional
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean),
    [content.devotional],
  );

  // Rendered only after mount: the date depends on the reader's device.
  const [dateLabel, setDateLabel] = useState("");
  useEffect(() => {
    setDateLabel(
      new Intl.DateTimeFormat(DATE_LANG[locale], {
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(new Date()),
    );
  }, [locale]);

  const amenKey = `lumena:amen:${content.journeyId ?? content.title}:${dayKey()}`;
  const [amen, setAmen] = useState(false);
  useEffect(() => {
    try {
      setAmen(window.localStorage.getItem(amenKey) === "1");
    } catch {
      setAmen(false);
    }
  }, [amenKey]);
  const sayAmen = () => {
    setAmen(true);
    try {
      window.localStorage.setItem(amenKey, "1");
    } catch {
      /* private mode: the moment still happens on screen */
    }
  };

  // Read aloud with the device's own voice, in the reader's language.
  const [canSpeak, setCanSpeak] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    setCanSpeak("speechSynthesis" in window);
    return () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);
  useEffect(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [content.title, locale]);
  const toggleSpeech = () => {
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const text = [content.title, content.scripture, content.reference, ...paragraphs, content.prayer]
      .filter(Boolean)
      .join(". ");
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = SPEECH_LANG[locale];
    utterance.rate = 0.92;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    synth.cancel();
    synth.speak(utterance);
    setSpeaking(true);
  };

  const shareVerse = async () => {
    const text = `“${content.scripture}” — ${content.reference}`;
    try {
      if (navigator.share) {
        await navigator.share({ text, url: window.location.origin });
        return;
      }
      await navigator.clipboard.writeText(text);
      toast.success(t("devo.copied"));
    } catch {
      /* the reader closed the share sheet */
    }
  };

  const otherReadings = (others.data ?? []).filter((j) => j.title !== content.title).slice(0, 6);

  // Hold still while today's reading arrives, rather than flashing sample text.
  if (loading) {
    return (
      <AppShell>
        <div className="mx-auto w-full max-w-2xl animate-pulse" aria-busy="true">
          <div className="mx-auto h-11 w-11 rounded-full bg-secondary" />
          <div className="mx-auto mt-6 h-9 w-2/3 rounded bg-secondary" />
          <div className="mt-10 h-64 rounded-3xl bg-secondary" />
          <div className="mt-8 h-4 w-full rounded bg-secondary" />
          <div className="mt-3 h-4 w-5/6 rounded bg-secondary" />
          <div className="mt-3 h-4 w-4/6 rounded bg-secondary" />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <article className="mx-auto w-full max-w-2xl pb-6">
        <header className="text-center">
          <span
            className="mx-auto grid h-11 w-11 place-items-center rounded-full"
            style={{
              background: "color-mix(in oklab, var(--gold) 16%, transparent)",
              color: "var(--gold)",
            }}
          >
            <Cross className="h-5 w-5" strokeWidth={1.6} aria-hidden />
          </span>
          <p
            className="mt-4 text-xs font-semibold uppercase tracking-[0.22em]"
            style={{ color: "var(--walnut)" }}
          >
            {t("devo.eyebrow")}
          </p>
          <h1 className="mt-3 font-serif text-[2rem] leading-[1.1] md:text-5xl">{content.title}</h1>
          <p className="mt-3 min-h-5 text-sm text-muted-foreground first-letter:uppercase">{dateLabel}</p>

          {/* The three movements of the reading, as quick jumps. */}
          <nav
            aria-label={t("devo.eyebrow")}
            className="mx-auto mt-6 grid max-w-sm grid-cols-3 gap-2 text-[13px]"
          >
            {[
              { href: "#devo-word", label: t("devo.step.word"), icon: BookOpenText },
              { href: "#devo-reflect", label: t("devo.step.reflect"), icon: Feather },
              { href: "#devo-prayer", label: t("devo.step.prayer"), icon: HandHeart },
            ].map(({ href, label, icon: Icon }) => (
              <a
                key={href}
                href={href}
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-border bg-card px-2 text-foreground/85 transition hover:bg-secondary"
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden />
                <span className="truncate">{label}</span>
              </a>
            ))}
          </nav>
        </header>

        {/* Verse of the day */}
        <section
          id="devo-word"
          className="relative mt-8 scroll-mt-24 overflow-hidden rounded-3xl border border-border bg-card px-6 py-8 text-center md:px-10 md:py-10"
        >
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 h-1"
            style={{
              background:
                "linear-gradient(90deg, transparent, var(--gold) 30%, var(--gold) 70%, transparent)",
            }}
          />
          <p
            className="text-[11px] font-semibold uppercase tracking-[0.22em]"
            style={{ color: "var(--gold)" }}
          >
            {t("devo.verse")}
          </p>
          <blockquote className="mt-4 font-serif text-[1.35rem] italic leading-[1.5] text-foreground md:text-[1.6rem]">
            “{content.scripture}”
          </blockquote>
          <p
            className="mt-4 text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: "var(--walnut)" }}
          >
            {content.reference}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {canSpeak && (
              <Button
                type="button"
                variant="outline"
                className="h-11 rounded-full px-5"
                onClick={toggleSpeech}
                aria-pressed={speaking}
              >
                {speaking ? (
                  <Square className="mr-2 h-4 w-4" aria-hidden />
                ) : (
                  <Volume2 className="mr-2 h-4 w-4" aria-hidden />
                )}
                {speaking ? t("devo.stop") : t("devo.listen")}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-full px-5"
              onClick={shareVerse}
            >
              <Share2 className="mr-2 h-4 w-4" aria-hidden />
              {t("devo.share")}
            </Button>
          </div>
        </section>

        {/* Reading */}
        <section className="mt-10">
          <h2
            className="text-[11px] font-semibold uppercase tracking-[0.22em]"
            style={{ color: "var(--walnut)" }}
          >
            {t("devo.reading")}
          </h2>
          <div className="mt-4 space-y-5 font-serif text-[1.125rem] leading-[1.75] text-foreground/90 md:text-[1.2rem]">
            {paragraphs.map((p, i) => (
              <p
                key={i}
                className={
                  i === 0
                    ? "first-letter:float-left first-letter:mr-2 first-letter:font-serif first-letter:text-[3.4rem] first-letter:leading-[0.85] first-letter:text-[color:var(--gold)]"
                    : undefined
                }
              >
                {p}
              </p>
            ))}
          </div>
        </section>

        {/* Reflection */}
        {content.reflection && (
          <section
            id="devo-reflect"
            className="mt-10 scroll-mt-24 rounded-2xl border border-border bg-secondary/50 p-6 md:p-8"
            style={{ borderLeft: "3px solid var(--gold)" }}
          >
            <h2
              className="text-[11px] font-semibold uppercase tracking-[0.22em]"
              style={{ color: "var(--walnut)" }}
            >
              {t("devo.reflect")}
            </h2>
            <p className="mt-3 font-serif text-xl leading-snug md:text-2xl">{content.reflection}</p>
            <Button asChild variant="outline" className="mt-5 h-11 w-full rounded-full px-5 sm:w-auto">
              <Link to="/journal">
                <Feather className="mr-2 h-4 w-4" aria-hidden />
                {t("devo.journal")}
              </Link>
            </Button>
          </section>
        )}

        {/* Prayer */}
        {content.prayer && (
          <section
            id="devo-prayer"
            className="mt-10 scroll-mt-24 rounded-3xl border border-border bg-card p-6 text-center md:p-10"
          >
            <HandHeart
              className="mx-auto h-7 w-7"
              strokeWidth={1.5}
              style={{ color: "var(--gold)" }}
              aria-hidden
            />
            <h2
              className="mt-3 text-[11px] font-semibold uppercase tracking-[0.22em]"
              style={{ color: "var(--walnut)" }}
            >
              {t("devo.prayer")}
            </h2>
            <p className="mt-4 whitespace-pre-line font-serif text-lg italic leading-[1.7] text-foreground/90 md:text-xl">
              {content.prayer}
            </p>
            {amen ? (
              <div className="mt-6" role="status">
                <p className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: "var(--gold)" }}>
                  <Check className="h-4 w-4" aria-hidden />
                  {t("devo.amenDone")}
                </p>
                <p className="mt-4 font-serif text-lg">{t("devo.blessing")}</p>
                <p className="mt-1 text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  {t("devo.blessingRef")}
                </p>
              </div>
            ) : (
              <Button type="button" className="mt-6 h-12 w-full rounded-full px-10 text-base sm:w-auto" onClick={sayAmen}>
                {t("devo.amen")}
              </Button>
            )}
          </section>
        )}

        <div className="mt-8 grid gap-3">
          <Button asChild variant="outline" className="h-12 w-full rounded-full text-[15px]">
            <Link to="/today" search={journey ? { journey } : {}}>
              <Puzzle className="mr-2 h-4 w-4" aria-hidden />
              {t("devo.puzzle")}
            </Link>
          </Button>
          {journey && (
            <Link
              to="/devotional"
              search={{}}
              className="py-2 text-center text-sm text-muted-foreground underline underline-offset-4"
            >
              {t("devo.backToday")}
            </Link>
          )}
        </div>

        {otherReadings.length > 0 && (
          <section className="mt-12">
            <h2 className="font-serif text-2xl">{t("devo.more")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("devo.moreSub")}</p>
            <ul className="mt-5 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
              {otherReadings.map((j) => (
                <li key={j.slug}>
                  <Link
                    to="/devotional"
                    search={{ journey: j.slug }}
                    className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 transition hover:bg-secondary/60"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-serif text-lg">{j.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {j.subtitle ? `${j.subtitle} · ` : ""}
                        {j.estimatedMinutes} {t("devo.minutes")}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </AppShell>
  );
}
