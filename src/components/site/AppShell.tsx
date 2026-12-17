import { cn } from "@/lib/utils";
import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { LanguageSelector } from "./LanguageSelector";
import {
  BookOpen,
  BookHeart,
  Compass,
  Heart,
  Home,
  PanelLeft,
  Puzzle,
  Sparkles,
  User,
  Users,
  Feather,
} from "lucide-react";
import { LumenaLogo } from "./LumenaLogo";
import { NotificationsMenu } from "./NotificationsMenu";
import { DarkModeToggle } from "./DarkModeToggle";
import { InstallPrompt } from "./InstallPrompt";
import { haptics } from "@/lib/mobile/haptics";
import { useHideOnScroll } from "@/lib/mobile/useHideOnScroll";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";

const COLLAPSE_KEY = "lumena:sidebar:collapsed";

export function AppShell({
  children,
  mainClassName,
}: {
  children: ReactNode;
  mainClassName?: string;
}) {
  const { t } = useI18n();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [collapsed, setCollapsed] = useState(false);
  const headerHidden = useHideOnScroll();
  const user = useCurrentUser();

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  };
  const items = [
    { to: "/my-journey", label: t("nav.myJourney"), icon: Home },
    { to: "/today", label: t("nav.today"), icon: Sparkles },
    { to: "/devotional", label: t("nav.devotional"), icon: BookHeart },
    { to: "/play", label: t("nav.play"), icon: Puzzle },
    { to: "/collections", label: t("nav.collections"), icon: BookOpen },
    { to: "/together", label: t("nav.together"), icon: Users },
    { to: "/progress", label: t("nav.progress"), icon: Compass },
    { to: "/journal", label: t("nav.journal"), icon: Feather },
    { to: "/favorites", label: t("nav.favorites"), icon: Heart },
    { to: "/profile", label: t("nav.profile"), icon: User },
  ];
  // The bottom bar carries the five destinations a reader needs on a phone.
  // The Devotional sits in the middle as the daily reading; Profile moved to
  // the avatar in the top bar, the way phone apps place the account.
  const mobileOrder = ["/my-journey", "/today", "/devotional", "/play", "/collections"];
  // Phone labels are shortened so five tabs never wrap or truncate.
  const shortLabels: Record<string, string> = {
    "/my-journey": t("nav.short.myJourney"),
    "/today": t("nav.short.today"),
    "/play": t("nav.short.play"),
    "/collections": t("nav.short.collections"),
    "/devotional": t("nav.short.devotional"),
  };
  const mobileItems = mobileOrder
    .map((to) => items.find((i) => i.to === to))
    .filter((i): i is (typeof items)[number] => Boolean(i))
    .map((i) => ({ ...i, label: shortLabels[i.to] ?? i.label }));

  return (
    <div className="journey-warm min-h-screen bg-background">
      <div className="mx-auto flex max-w-[1400px] flex-col md:flex-row">
        <aside
          className={`hidden shrink-0 border-r border-border/60 transition-[width] duration-200 md:block ${
            collapsed ? "w-[60px]" : "w-[196px]"
          }`}
        >
          <div className="sticky top-0 flex h-screen flex-col">
            <div
              className={`flex items-center gap-1 py-5 ${collapsed ? "justify-center px-2" : "justify-between px-4"}`}
            >
              {!collapsed && (
                <Link to="/my-journey" className="flex min-w-0 items-center">
                  <LumenaLogo size="sm" />
                </Link>
              )}
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground/70 transition hover:bg-secondary/60 hover:text-foreground"
              >
                <PanelLeft className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
            <nav className="flex-1 border-t border-border/50">
              {items.map((i) => {
                const active = pathname === i.to || pathname.startsWith(`${i.to}/`);
                const Icon = i.icon;
                return (
                  <Link
                    key={i.to}
                    to={i.to}
                    title={collapsed ? i.label : undefined}
                    className={`flex items-center border-b border-border/50 text-[13px] transition ${
                      collapsed ? "justify-center px-0 py-3" : "gap-3 px-4 py-2.5"
                    } ${
                      active
                        ? "bg-secondary/70 text-foreground"
                        : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.5} />
                    {!collapsed && <span className="truncate">{i.label}</span>}
                  </Link>
                );
              })}
            </nav>
            <div className={`border-t border-border/50 py-3 ${collapsed ? "px-2" : "px-4"}`}>
              <div
                className={`flex items-center gap-2 ${collapsed ? "flex-col" : "justify-between"}`}
              >
                <Link
                  to="/settings"
                  title={t("nav.settings")}
                  className="truncate text-xs text-muted-foreground hover:text-foreground"
                >
                  {collapsed ? "···" : t("nav.settings")}
                </Link>
                <LanguageSelector />
                <DarkModeToggle variant="compact" />
              </div>
            </div>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Compact app header: fixed height, blurred, slides away on scroll
              down and returns on the first upward gesture. */}
          <header
            className={`app-topbar sticky top-0 z-40 flex h-14 items-center justify-between gap-2 px-3 md:hidden ${
              headerHidden ? "app-topbar--hidden" : ""
            }`}
          >
            <Link to="/my-journey" className="tap-scale flex shrink-0 items-center">
              <span className="min-[440px]:hidden"><LumenaLogo variant="mark" size="sm" /></span>
              <span className="hidden min-[440px]:inline-flex"><LumenaLogo size="sm" /></span>
            </Link>
            <div className="flex items-center gap-1.5">
              <LanguageSelector />
              <DarkModeToggle variant="compact" />
              <NotificationsMenu />
              {/* Progress has no slot in the five-tab bar, so it lives here. */}
              <Link
                to="/progress"
                aria-label={t("nav.progress")}
                aria-current={pathname === "/progress" ? "page" : undefined}
                className={`tap-scale grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors ${
                  pathname === "/progress" ? "bg-primary/12 text-primary" : "text-muted-foreground"
                }`}
              >
                <Compass className="h-5 w-5" strokeWidth={1.6} />
              </Link>
              <Link
                to="/profile"
                aria-label={t("nav.profile")}
                aria-current={pathname === "/profile" ? "page" : undefined}
                className="tap-scale grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-[13px] font-semibold text-primary-foreground"
              >
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                ) : user.userId ? (
                  user.initial
                ) : (
                  <User className="h-5 w-5" strokeWidth={1.6} />
                )}
              </Link>
            </div>
          </header>
          <main
            className={cn(
              "app-main app-page-transition min-w-0 flex-1 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-5 md:px-10 md:py-12",
              mainClassName,
            )}
            key={pathname}
          >
            {children}
          </main>
          <nav className="app-tabbar fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 md:hidden">
            {mobileItems.map((i) => {
              const active = pathname === i.to || pathname.startsWith(`${i.to}/`);
              const Icon = i.icon;
              return (
                <Link
                  key={i.to}
                  to={i.to}
                  onClick={() => haptics.tap()}
                  aria-current={active ? "page" : undefined}
                  className={`tap-scale relative flex min-h-[60px] flex-col items-center justify-center gap-1.5 text-[11px] transition-colors ${
                    active ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  <span
                    className={`grid h-8 w-14 place-items-center rounded-full transition-all duration-200 ${
                      active ? "scale-100 bg-primary/12" : "scale-90 bg-transparent"
                    }`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={active ? 2 : 1.5} />
                  </span>
                  <span className="truncate leading-none">{i.label}</span>
                </Link>
              );
            })}
          </nav>
          <InstallPrompt />
        </div>
      </div>
    </div>
  );
}
