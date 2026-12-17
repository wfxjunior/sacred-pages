import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { LogOut, Settings as SettingsIcon, Share2, Sparkles } from "lucide-react";
import { AppShell } from "@/components/site/AppShell";
import { ShareModal } from "@/components/site/ShareModal";
import { AvatarUploader } from "@/components/site/AvatarUploader";
import { AccessCircle } from "@/components/site/AccessCircle";
import { RequireAuth, PRIVATE_ROUTE_META } from "@/components/site/RequireAuth";
import { Button } from "@/components/ui/button";
import { getSubscriptionStatus } from "@/lib/stripe/billing.functions";
import { useI18n } from "@/lib/i18n";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { authService } from "@/lib/auth/service";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — Lumena" },
      { name: "description", content: "Your identity, sharing and membership in one calm place." },
      { property: "og:title", content: "Profile — Lumena" },
      { property: "og:description", content: "Your personal account and sharing preferences." },
      PRIVATE_ROUTE_META,
    ],
  }),
  component: () => (
    <RequireAuth>
      <ProfilePage />
    </RequireAuth>
  ),
});

function ProfilePage() {
  const { t } = useI18n();
  const user = useCurrentUser();
  const fetchSubscription = useServerFn(getSubscriptionStatus);
  const subscription = useQuery({
    queryKey: ["billing", user.userId ?? "anonymous", "status"],
    enabled: Boolean(user.userId),
    staleTime: 60_000,
    queryFn: () => fetchSubscription({}),
  });
  const isPremium = subscription.data?.isPremium ?? false;

  const handleSignOut = async () => {
    await authService.signOut();
    window.location.assign("/");
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-8 md:space-y-10">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <AvatarUploader
              userId={user.userId}
              initial={user.initial}
              avatarUrl={user.avatarUrl}
              avatarPath={user.avatarPath}
              onChanged={user.refresh}
            />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                {t("profile.eyebrow")}
              </p>
              <h1 className="mt-1 truncate font-serif text-3xl leading-tight md:text-4xl">
                {user.displayName ?? ""}
              </h1>
              <p className="mt-1 text-[13px] text-muted-foreground">{t("profile.since")}</p>
            </div>
          </div>
          <ShareModal
            trigger={
              <Button variant="outline" className="h-11 w-full rounded-full px-5 sm:w-auto">
                <Share2 className="mr-1.5 h-4 w-4 text-primary" aria-hidden="true" />
                {t("profile.shareJourney")}
              </Button>
            }
            kind={t("profile.share.kind")}
            title={t("profile.share.title")}
            reference={t("profile.share.ref")}
            excerpt={t("profile.share.excerpt")}
          />
        </header>

        <section className="rounded-2xl border border-border/60 bg-card p-5 md:p-6" aria-labelledby="profile-plan-title">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              {t("profile.membership")}
            </p>
          </div>
          {subscription.isLoading ? (
            <div className="mt-4 h-8 w-36 animate-pulse rounded bg-secondary" aria-busy="true" />
          ) : (
            <>
              <h2 id="profile-plan-title" className="mt-2 font-serif text-2xl">
                {isPremium ? t("profile.planPremium") : t("profile.planFree")}
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                {isPremium ? t("profile.planPremiumHint") : t("profile.planFreeHint")}
              </p>
            </>
          )}
          <Button asChild variant="outline" className="mt-5 h-11 w-full rounded-full sm:w-auto">
            <Link to="/settings" hash="membership">{t("profile.managePlan")}</Link>
          </Button>
        </section>

        <AccessCircle userId={user.userId} email={user.email} />

        <section className="border-t border-border/60 pt-6" aria-label={t("settings.section.account")}>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild variant="outline" className="h-11 w-full rounded-full sm:w-auto">
              <Link to="/settings">
                <SettingsIcon className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {t("nav.settings")}
              </Link>
            </Button>
            {user.userId && (
              <Button variant="ghost" className="h-11 w-full rounded-full text-muted-foreground sm:w-auto" onClick={() => void handleSignOut()}>
                <LogOut className="mr-1.5 h-4 w-4" aria-hidden="true" />
                {t("auth.signOut")}
              </Button>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
