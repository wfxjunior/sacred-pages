import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { useI18n } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { useCatalogCollections, type CatalogCollection } from "@/lib/content/catalog";
import { publicContent, type PublicJourney } from "@/lib/content/public-repository";
import { journeyApi, journeyQueryKeys } from "./api";
import { nextJourney, resumeFraction, startedCollections } from "./resume";

export type ContinueItem = {
  collection: CatalogCollection;
  completed: number;
  total: number;
  /** 0..1 */
  fraction: number;
};

/**
 * What the reader's home offers under "Continue": the collections they really
 * began, newest activity first, and the next unfinished journey of the most
 * recent one. Empty for a reader with no completions — never sample content.
 */
export function useContinue(): {
  loading: boolean;
  current: (ContinueItem & { next: PublicJourney | null; nextLoading: boolean }) | null;
  others: ContinueItem[];
  startedIds: string[];
} {
  const user = useCurrentUser();
  const { locale } = useI18n();
  const userId = user.userId ?? "anonymous";
  const enabled = Boolean(user.userId) && isSupabaseConfigured();

  const progress = useQuery({
    queryKey: journeyQueryKeys.collectionProgress(userId),
    enabled,
    staleTime: 60_000,
    queryFn: () => journeyApi.collectionProgress(user.userId!),
  });
  const catalog = useCatalogCollections();

  const items = useMemo<ContinueItem[]>(() => {
    const byId = new Map((catalog.data ?? []).map((c) => [c.id, c]));
    return startedCollections(progress.data ?? []).flatMap((row) => {
      const collection = byId.get(row.collection_id);
      if (!collection) return [];
      const total = Math.max(row.journeys_available, collection.count);
      return [
        {
          collection,
          completed: row.journeys_completed,
          total,
          fraction: resumeFraction(row.journeys_completed, total),
        },
      ];
    });
  }, [progress.data, catalog.data]);

  const first = items[0] ?? null;
  const firstId = first?.collection.id ?? "";

  const journeys = useQuery({
    queryKey: ["catalog", "collection-journeys", firstId, locale],
    enabled: enabled && Boolean(firstId),
    staleTime: 5 * 60_000,
    queryFn: () => publicContent.getJourneysForCollection(firstId, locale),
  });
  const completedIds = useQuery({
    queryKey: [...journeyQueryKeys.all(userId), "completed-journeys"],
    enabled: enabled && Boolean(firstId),
    staleTime: 60_000,
    queryFn: () => journeyApi.completedJourneyIds(user.userId!),
  });

  const nextLoading = Boolean(firstId) && (journeys.isLoading || completedIds.isLoading);
  const next =
    journeys.data && completedIds.data
      ? nextJourney(journeys.data, new Set(completedIds.data))
      : null;

  return {
    loading: user.loading || (enabled && (progress.isLoading || catalog.isLoading)),
    current: first ? { ...first, next, nextLoading } : null,
    others: items.slice(1),
    startedIds: items.map((i) => i.collection.id),
  };
}
