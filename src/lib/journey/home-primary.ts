export type HomePrimaryAction = "loading" | "continue" | "today";

/**
 * The personal home has one main action. A real unfinished collection takes
 * priority; otherwise the daily journey is the way in. While the next journey
 * is being resolved, keep the continue card stable instead of flashing Today.
 */
export function homePrimaryAction(input: {
  loading: boolean;
  hasCurrent: boolean;
  nextLoading: boolean;
  hasNext: boolean;
}): HomePrimaryAction {
  if (input.loading) return "loading";
  if (input.hasCurrent && (input.nextLoading || input.hasNext)) return "continue";
  return "today";
}
