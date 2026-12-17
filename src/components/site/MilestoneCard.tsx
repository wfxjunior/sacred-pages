import { Check, Lock } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { Milestone } from "@/lib/mock/milestones";

const CATEGORY_LABEL_KEYS: Record<Milestone["category"], string> = {
  Consistency: "profile.category.consistency",
  "Journey Progress": "profile.category.journey",
  "Shared Journey": "profile.category.shared",
  "Personal Growth": "profile.category.personal",
};

export function MilestoneCard({ m }: { m: Milestone }) {
  const { t } = useI18n();
  const Icon = m.icon;
  const achieved = m.achieved;
  return (
    <div className={`relative flex flex-col rounded-2xl border p-5 ${achieved ? "border-border/60 bg-card" : "border-dashed border-border/60 bg-card/40"}`}>
      <div className="flex items-center justify-between gap-3">
        <span
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{
            background: achieved
              ? `color-mix(in oklab, ${m.accent} 14%, transparent)`
              : "color-mix(in oklab, var(--muted-foreground) 8%, transparent)",
            color: achieved ? m.accent : "var(--muted-foreground)",
          }}
        >
          <Icon className="h-5 w-5" strokeWidth={1.6} />
        </span>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${achieved ? "" : "border border-border/60 text-muted-foreground"}`}
          style={achieved ? {
            background: `color-mix(in oklab, ${m.accent} 14%, transparent)`,
            color: m.accent,
          } : undefined}
        >
          {achieved ? <Check className="h-3 w-3" strokeWidth={2.5} /> : <Lock className="h-3 w-3" />}
          {achieved ? t("profile.reached") : t("profile.ahead")}
        </span>
      </div>
      <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {t(CATEGORY_LABEL_KEYS[m.category])}
      </p>
      <p className="mt-1 font-serif text-lg leading-snug">{m.title}</p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{m.description}</p>
      {achieved && m.date && <p className="mt-4 text-[11px] text-muted-foreground">{m.date}</p>}
    </div>
  );
}
