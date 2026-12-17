import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Feather, Heart, HelpCircle, Settings, User, Users } from "lucide-react";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { DarkModeToggle } from "./DarkModeToggle";
import { LanguageSelector } from "./LanguageSelector";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { useI18n } from "@/lib/i18n";
import { haptics } from "@/lib/mobile/haptics";
import { TOUR_START_EVENT } from "@/lib/onboarding/tour";

/** Mobile account sheet: secondary destinations and immediate preferences,
 * without crowding the app's top bar. */
export function AccountMenu() {
  const { t } = useI18n();
  const user = useCurrentUser();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [open, setOpen] = useState(false);
  const links = [
    { to: "/profile", label: t("nav.profile"), icon: User },
    { to: "/journal", label: t("nav.journal"), icon: Feather },
    { to: "/favorites", label: t("nav.favorites"), icon: Heart },
    { to: "/together", label: t("nav.together"), icon: Users },
    { to: "/settings", label: t("nav.settings"), icon: Settings },
  ] as const;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={t("nav.account")}
          className="tap-scale grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-[13px] font-semibold text-primary-foreground"
          onClick={() => haptics.tap()}
        >
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
          ) : user.userId ? (
            user.initial
          ) : (
            <User className="h-5 w-5" strokeWidth={1.6} />
          )}
        </button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="max-h-[88dvh] overflow-y-auto rounded-t-3xl border-border/60 bg-card p-0 pb-[env(safe-area-inset-bottom)]"
      >
        <SheetHeader className="border-b border-border/60 p-5 pr-12 text-left">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                user.initial
              )}
            </span>
            <div className="min-w-0">
              <SheetTitle className="truncate font-serif text-xl">{user.displayName ?? t("nav.profile")}</SheetTitle>
              <SheetDescription className="truncate text-xs">{user.email ?? t("account.menu.sub")}</SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <section className="grid grid-cols-2 gap-3 border-b border-border/60 p-4" aria-label={t("nav.account")}>
          <div className="flex min-h-12 items-center justify-between gap-2 rounded-xl bg-secondary/50 px-3">
            <span className="text-xs font-medium">{t("settings.journey.language")}</span>
            <LanguageSelector />
          </div>
          <div className="flex min-h-12 items-center justify-between gap-2 rounded-xl bg-secondary/50 px-3">
            <span className="text-xs font-medium">{t("settings.appearance.themeLabel")}</span>
            <DarkModeToggle variant="compact" />
          </div>
        </section>

        <nav className="p-3" aria-label={t("nav.account")}>
          {links.map(({ to, label, icon: Icon }) => {
            const active = pathname === to || pathname.startsWith(`${to}/`);
            return (
              <SheetClose asChild key={to}>
                <Link
                  to={to}
                  aria-current={active ? "page" : undefined}
                  onClick={() => haptics.tap()}
                  className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-[15px] transition ${active ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"}`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  {label}
                </Link>
              </SheetClose>
            );
          })}
          <button
            type="button"
            onClick={() => {
              haptics.tap();
              setOpen(false);
              // Let the sheet close first so the tour can point at the menu.
              window.setTimeout(() => window.dispatchEvent(new Event(TOUR_START_EVENT)), 350);
            }}
            className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] text-muted-foreground transition hover:bg-secondary/60 hover:text-foreground"
          >
            <HelpCircle className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} aria-hidden="true" />
            {t("tour.replay")}
          </button>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
