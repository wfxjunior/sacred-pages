import { useEffect, useMemo, useState } from "react";
import { RequireAuth, PRIVATE_ROUTE_META } from "@/components/site/RequireAuth";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/site/AppShell";
import { GameStage } from "@/components/games/GameStage";
import { FinishTheVerseGame } from "@/components/games/finish-the-verse/FinishTheVerseGame";
import { useDailyJourney } from "@/lib/content/catalog";
import { dateKey } from "@/lib/content/word-history";
import {
  buildFinishVerseRound,
  resolveFinishVerseSettings,
  tokenizeVerse,
} from "@/lib/finish-the-verse/engine";
import type { VersePassage } from "@/lib/finish-the-verse/types";
import { finishVersePassagesForLocale } from "@/lib/finish-the-verse/verses";
import { GAME_REGISTRY, type GameDifficulty } from "@/lib/games";
import { useI18n } from "@/lib/i18n";
import { GameDifficultyPicker } from "@/components/games/GameDifficultyPicker";
import { useGamePosition } from "@/lib/games/useGamePosition";

// Finish the Verse: progressive Scripture memorization. The day's real
// journey verse leads the pool when one is available; a curated public-domain
// set keeps the practice rich either way. Distractor words are drawn from the
// other verses, so the bank always sounds like Scripture.

const GAME = GAME_REGISTRY.finish_the_verse;

export const Route = createFileRoute("/play/finish-the-verse")({
  head: () => ({
    meta: [
      PRIVATE_ROUTE_META,
      { title: "Finish the Verse — Lumena" },
      {
        name: "description",
        content: "Progressive Scripture memorization: the verse fades, your memory completes it.",
      },
    ],
  }),
  // Playing needs an account: visitors are sent to sign in and brought back.
  component: () => (
    <RequireAuth>
      <FinishTheVersePage />
    </RequireAuth>
  ),
});

function FinishTheVersePage() {
  const { t, locale } = useI18n();
  // Difficulty and place in the pool persist per device, so returning to
  // the journey and coming back resumes exactly where the reader stood.
  const { difficulty, chooseDifficulty, cursor, setCursor } = useGamePosition("finish_the_verse");
  // Date resolves after hydration so SSR and client never disagree at midnight.
  const [seed, setSeed] = useState(() => dateKey());
  useEffect(() => setSeed(dateKey()), []);

  const daily = useDailyJourney();
  const passages = useMemo(() => {
    const curated = finishVersePassagesForLocale(locale);
    const scripture = daily.data?.scripture[0];
    if (!scripture?.stored_text || !scripture.display_reference) return curated;
    const todays: VersePassage = {
      reference: scripture.display_reference,
      text: scripture.stored_text,
      journeyTitle: daily.data?.title,
    };
    // Enough words to hide at least a few — otherwise the curated set leads.
    if (tokenizeVerse(todays.text).filter((token) => token.matchable).length < 5) return curated;
    return [todays, ...curated.filter((p) => p.reference !== todays.reference)];
  }, [daily.data, locale]);

  const passage = passages[cursor % passages.length]!;

  const round = useMemo(() => {
    const distractors = passages
      .filter((p) => p.reference !== passage.reference)
      .flatMap((p) =>
        tokenizeVerse(p.text)
          .map((token) => token.matchable)
          .filter((word): word is string => word != null),
      );
    return buildFinishVerseRound(
      passage,
      resolveFinishVerseSettings(difficulty),
      distractors,
      `${seed}:${locale}`,
    );
  }, [passage, passages, difficulty, seed, locale]);

  return (
    <AppShell>
      <GameStage>
        <header className="mb-6 text-center">
          <p className="text-[11px] uppercase tracking-[0.22em]" style={{ color: "var(--walnut)" }}>
            {t("games.eyebrow")}
          </p>
          <h1 className="mt-1 font-serif text-3xl leading-tight sm:text-4xl">{t(GAME.nameKey)}</h1>
          <p className="mx-auto mt-2 max-w-md text-[14px] text-muted-foreground">
            {t(GAME.descriptionKey)}
          </p>

          <GameDifficultyPicker
            value={difficulty}
            options={GAME.supportedDifficulties}
            onChange={chooseDifficulty}
          />

          <p className="mt-3 text-[12px] tabular-nums text-muted-foreground">
            {(cursor % passages.length) + 1} {t("ui.of")} {passages.length}
            {round.journeyTitle ? ` · ${round.journeyTitle}` : ""}
          </p>
        </header>

        <FinishTheVerseGame
          key={`${passage.reference}:${cursor}:${difficulty}`}
          round={round}
          difficulty={difficulty}
          onContinue={() => setCursor((c) => c + 1)}
          onTryAnother={() => setCursor((c) => c + Math.max(1, Math.floor(passages.length / 2)))}
        />
      </GameStage>
    </AppShell>
  );
}
