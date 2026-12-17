import { useI18n } from "@/lib/i18n";
import { useMilestones } from "@/lib/journey/hooks";
import { cn } from "@/lib/utils";

/**
 * The reader's own earned milestones, newest first. Shows a plain sentence
 * when there are none — never example achievements.
 */
export function RecentMilestones({
  limit = 5,
  className,
  rowClassName = "py-3",
}: {
  limit?: number;
  className?: string;
  rowClassName?: string;
}) {
  const { t, locale } = useI18n();
  const { milestones, loading } = useMilestones();
  const earned = milestones
    .filter((m) => m.earned && m.earnedAt)
    .sort((a, b) => (b.earnedAt ?? "").localeCompare(a.earnedAt ?? ""))
    .slice(0, limit);

  if (loading) {
    return (
      <div className={cn(rowClassName, className)} aria-busy="true">
        <div className="h-4 w-2/3 animate-pulse rounded bg-secondary" />
      </div>
    );
  }

  if (earned.length === 0) {
    return (
      <p className={cn("text-sm text-muted-foreground", rowClassName, className)}>
        {t("app.milestones.empty")}
      </p>
    );
  }

  return (
    <ul className={cn("divide-y divide-border", className)}>
      {earned.map((m) => (
        <li
          key={m.definition.id}
          className={cn(
            "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4 text-sm",
            rowClassName,
          )}
        >
          <span className="min-w-0">
            <span className="block font-medium">{m.title}</span>
            {m.description && (
              <span className="mt-0.5 block text-muted-foreground">{m.description}</span>
            )}
          </span>
          <span className="shrink-0 text-muted-foreground">
            {new Date(m.earnedAt!).toLocaleDateString(locale, {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </span>
        </li>
      ))}
    </ul>
  );
}
