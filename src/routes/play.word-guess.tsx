import { useEffect, useMemo, useState } from "react";
import { RequireAuth, PRIVATE_ROUTE_META } from "@/components/site/RequireAuth";
import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/site/AppShell";
import { GameStage } from "@/components/games/GameStage";
import { WordGuessGame } from "@/components/games/word-guess/WordGuessGame";
import { useI18n } from "@/lib/i18n";
import { GameDifficultyPicker } from "@/components/games/GameDifficultyPicker";
import { useGamePosition } from "@/lib/games/useGamePosition";
import { wordGuessPool } from "@/lib/word-guess/pool";
import { dateKey } from "@/lib/content/word-history";
import { GAME_REGISTRY } from "@/lib/games";

// Word Guess lives under /play — a sibling experience to the Today word
// search, deliberately absent from primary navigation while the mode matures.
// The word-search experience is untouched by this route.

export const Route = createFileRoute("/play/word-guess")({
  head: () => ({
    meta: [
      PRIVATE_ROUTE_META,
      { title: "Word Guess — Lumena" },
      {
        name: "description",
        content:
          "A quiet Scripture guessing game: a question, a hidden answer, one letter at a time.",
      },
    ],
  }),
  // Playing needs an account: visitors are sent to sign in and brought back.
  component: () => (
    <RequireAuth>
      <WordGuessPage />
    </RequireAuth>
  ),
});

const GAME = GAME_REGISTRY.word_guess;

function WordGuessPage() {
  const { t, locale } = useI18n();
  // Difficulty and place in the pool persist per device, so returning to
  // the journey and coming back resumes exactly where the reader stood.
  const { difficulty, chooseDifficulty, cursor, setCursor } = useGamePosition("word_guess");

  // The whole pool is playable at every level; the day decides the order.
  const [seed, setSeed] = useState(() => dateKey());
  useEffect(() => setSeed(dateKey()), []);
  const pool = useMemo(() => wordGuessPool(locale, difficulty, seed), [locale, difficulty, seed]);

  const question = pool[cursor % pool.length]!;

  return (
    <AppShell>
      <GameStage>
        <header className="mb-6 text-center">
          <p className="text-[11px] uppercase tracking-[0.22em]" style={{ color: "var(--walnut)" }}>
            {t("wordguess.eyebrow")}
          </p>
          <h1 className="mt-1 font-serif text-3xl leading-tight sm:text-4xl">
            {t("wordguess.title")}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-[14px] text-muted-foreground">
            {t("wordguess.subtitle")}
          </p>

          <GameDifficultyPicker
            value={difficulty}
            options={GAME.supportedDifficulties}
            onChange={chooseDifficulty}
          />

          <p className="mt-3 text-[12px] tabular-nums text-muted-foreground">
            {(cursor % pool.length) + 1} {t("ui.of")} {pool.length}
          </p>
        </header>

        <WordGuessGame
          key={`${question.id}:${cursor}`}
          question={question}
          onContinue={() => setCursor((c) => c + 1)}
          onTryAnother={() => setCursor((c) => c + Math.max(1, Math.floor(pool.length / 2)))}
        />
      </GameStage>
    </AppShell>
  );
}
