// The guided tour a reader sees the first time they open their personal area.
// Steps point at the navigation the reader is actually looking at (bottom bar
// on a phone, side menu on a computer) through `data-tour` attributes.

export type TourTarget =
  | "my-journey"
  | "today"
  | "devotional"
  | "play"
  | "collections"
  | "progress"
  | "account";

export interface TourStep {
  id: string;
  /** Element to spotlight; none for the opening card. */
  target: TourTarget | null;
  titleKey: string;
  bodyKey: string;
}

export const TOUR_STEPS: readonly TourStep[] = [
  { id: "welcome", target: null, titleKey: "tour.welcome.title", bodyKey: "tour.welcome.body" },
  { id: "my-journey", target: "my-journey", titleKey: "tour.myJourney.title", bodyKey: "tour.myJourney.body" },
  { id: "today", target: "today", titleKey: "tour.today.title", bodyKey: "tour.today.body" },
  { id: "devotional", target: "devotional", titleKey: "tour.devotional.title", bodyKey: "tour.devotional.body" },
  { id: "play", target: "play", titleKey: "tour.play.title", bodyKey: "tour.play.body" },
  { id: "collections", target: "collections", titleKey: "tour.collections.title", bodyKey: "tour.collections.body" },
  { id: "progress", target: "progress", titleKey: "tour.progress.title", bodyKey: "tour.progress.body" },
  { id: "account", target: "account", titleKey: "tour.account.title", bodyKey: "tour.account.body" },
];

/** Navigation path → tour target, for tagging the menu items. */
export const TOUR_TARGET_BY_PATH: Readonly<Record<string, TourTarget>> = {
  "/my-journey": "my-journey",
  "/today": "today",
  "/devotional": "devotional",
  "/play": "play",
  "/collections": "collections",
  "/progress": "progress",
};

export const TOUR_START_EVENT = "lumena:tour:start";

export function tourSeenKey(userId: string): string {
  return `lumena:tour:done:${userId}`;
}

/**
 * The tour opens by itself only for a signed-in reader who has never finished
 * or skipped it — on this device or, through their account, on any other.
 */
export function shouldStartTour(input: {
  loading: boolean;
  userId: string | null;
  seenOnDevice: boolean;
  /** `undefined` while the account has not answered yet. */
  onboardedAt: string | null | undefined;
}): boolean {
  if (input.loading || !input.userId) return false;
  if (input.seenOnDevice) return false;
  if (input.onboardedAt === undefined) return false;
  return input.onboardedAt === null;
}
