import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { LogOut, Menu, Moon, Settings, Sun, User, X } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { LumenaLogo } from "./LumenaLogo";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { authService } from "@/lib/auth/service";
import { useQueryClient } from "@tanstack/react-query";

type NavItem = {
  href: string;
  label: string;
  type: "route" | "hash";
  /** Small, quiet status word. Deliberately not a coloured dot or a count. */
  badge?: string;
};

export function Header() {
  const { t } = useI18n();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const user = useCurrentUser();
  const signedIn = !!user.userId;
  const { resolved, setMode } = useTheme();
  const isDark = resolved === "dark";

  async function handleSignOut() {
    try {
      await queryClient.cancelQueries();
      queryClient.clear();
      await authService.signOut();
    } catch {
      // Ignore: the session is cleared locally even if the network call fails.
    } finally {
      setOpen(false);
      await navigate({ to: "/", replace: true });
    }
  }

  const isHero = pathname === "/";

  useEffect(() => {
    if (!isHero) return;
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHero]);

  const nav: NavItem[] = [
    { href: "/", label: t("nav.home"), type: "route" },
    { href: "/features", label: t("nav.features"), type: "route" },
    { href: "/collections", label: t("nav.collections"), type: "route" },
    { href: "/play", label: t("games.hub.title"), type: "route" },
    // Scrolls to the landing-page section. Absolute so it also works from
    // another route, where a bare "#living-journal" would go nowhere.
    { href: "/#living-journal", label: t("nav.livingJournal"), type: "hash" },
    { href: "/pricing", label: t("nav.pricing"), type: "route" },
    { href: "/donate", label: t("nav.donate"), type: "route" },
  ];

  const label = (n: NavItem) =>
    n.badge ? (
      <span className="inline-flex items-baseline gap-1.5">
        {n.label}
        <span
          className="rounded-full border px-1.5 py-px text-[9px] font-medium uppercase tracking-[0.12em]"
          style={{
            borderColor: "color-mix(in oklab, var(--gold) 40%, transparent)",
            color: "color-mix(in oklab, var(--gold) 92%, var(--foreground))",
          }}
        >
          {n.badge}
        </span>
      </span>
    ) : (
      n.label
    );

  /**
   * Hash links must not do a full page load. When already on the landing page
   * we smooth-scroll in place; from another route we navigate first and scroll
   * once the section has mounted.
   */
  const scrollToHash = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return false;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    return true;
  };

  const onHashClick = (href: string, onClick?: () => void) => (e: React.MouseEvent) => {
    e.preventDefault();
    onClick?.();
    const [path, id] = href.split("#");
    const to = path || "/";
    if (pathname === to) {
      scrollToHash(id);
      window.history.replaceState(null, "", `${to}#${id}`);
      return;
    }
    void navigate({ to, hash: id }).then(() => {
      // Two frames: the route component mounts, then layout settles.
      requestAnimationFrame(() => requestAnimationFrame(() => scrollToHash(id)));
    });
  };

  const renderLink = (n: NavItem, className: string, onClick?: () => void) => {
    if (n.type === "route") {
      return (
        <Link key={n.href} to={n.href} onClick={onClick} className={className}>
          {label(n)}
        </Link>
      );
    }
    return (
      <a key={n.href} href={n.href} onClick={onHashClick(n.href, onClick)} className={className}>
        {label(n)}
      </a>
    );
  };

  const headerBase = isHero
    ? `fixed top-0 z-50 w-full transition-all duration-300 ${
        scrolled || open
          ? "border-b border-[#E4E0D6] bg-white/80 backdrop-blur-xl dark:border-border dark:bg-background/85"
          : "bg-[#FCFBF8]/60 dark:bg-background/60"
      }`
    : "sticky top-0 z-40 w-full border-b border-border/50 bg-background/75 backdrop-blur-xl";

  const navLink = (active: boolean) =>
    `relative whitespace-nowrap text-[13px] font-medium transition ${
      active
        ? "text-foreground after:absolute after:-bottom-1.5 after:left-0 after:h-0.5 after:w-full after:rounded-full after:bg-foreground"
        : "text-muted-foreground hover:text-foreground"
    }`;

  return (
    <header className={headerBase}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 sm:px-6">
        {/*
          The brand is Lumena, so the header carries the Lumena tiles — not the
          hero experience name, which stays on the hero headline. Two sizes
          rather than one scaled instance: the tiles are pixel-sized, and a
          compact mark keeps the row from crowding the menu button on a narrow
          phone. Both stay well inside the h-16 row, so the header does not grow.
        */}
        {/*
          h-11 gives a comfortable tap target on a phone without growing the
          h-16 row. The breakpoint switch lives on wrapper spans, not on the
          logo itself: LumenaLogo sets `inline-flex` on its own root, and a
          `hidden` passed alongside it would sit at equal specificity and lose.
        */}
        <Link to="/" className="flex h-11 shrink-0 items-center" aria-label="Lumena">
          <span className="sm:hidden">
            <LumenaLogo size="sm" />
          </span>
          <span className="hidden sm:block">
            <LumenaLogo size="md" />
          </span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          {nav.map((n) => {
            const active = n.type === "route" && pathname === n.href;
            return renderLink(n, navLink(active));
          })}
        </nav>

        {/*
          The marketing header stays deliberately bare: navigation, one quiet
          sign-in link and one primary action. Language, theme, notifications
          and fullscreen belong to the reading app (AppShell) and the footer —
          in the hero they only compete with the promise.
        */}
        <div className="hidden items-center gap-4 lg:flex">
          {signedIn ? (
            <>
              {/* A signed-in reader's way back to their own space from any
                  public page: their home and their progress. */}
              <Link
                to="/my-journey"
                className="whitespace-nowrap text-[13px] font-medium text-foreground transition hover:opacity-70"
              >
                {t("nav.myJourney")}
              </Link>
              <Link
                to="/progress"
                className="whitespace-nowrap text-[13px] font-medium text-muted-foreground transition hover:text-foreground"
              >
                {t("nav.progress")}
              </Link>
              <Link
                to="/today"
                className="hidden whitespace-nowrap text-[13px] font-medium text-muted-foreground transition hover:text-foreground 2xl:inline"
              >
                {t("nav.today")}
              </Link>
              <Link
                to="/profile"
                aria-label={user.displayName ?? t("nav.profile")}
                className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border/70 p-1 text-[13px] font-medium transition hover:bg-secondary xl:pr-3"
              >
                <span
                  className="grid h-7 w-7 place-items-center overflow-hidden rounded-full text-[12px] font-semibold text-white"
                  style={{ background: "var(--walnut)" }}
                >
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    user.initial
                  )}
                </span>
                <span className="hidden max-w-[140px] truncate xl:inline">{user.displayName}</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/signin"
                className="px-3 text-[13px] font-medium text-muted-foreground transition hover:text-foreground"
              >
                {t("cta.signin")}
              </Link>
              <Button
                asChild
                size="sm"
                className="rounded-full bg-[#2B2B2B] px-4 text-white hover:bg-[#2B2B2B]/90 dark:bg-[#F5F2EB] dark:text-[#171817] dark:hover:bg-white"
              >
                <Link to="/signup">{t("cta.startFree")}</Link>
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          {signedIn && (
            <Link
              to="/profile"
              aria-label={user.displayName ?? t("nav.profile")}
              className="grid h-9 w-9 place-items-center overflow-hidden rounded-full text-[13px] font-semibold text-white"
              style={{ background: "var(--walnut)" }}
            >
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                user.initial
              )}
            </Link>
          )}
          <button
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border/70 bg-background/80 text-foreground shadow-sm backdrop-blur transition hover:bg-secondary"
            onClick={() => setOpen((v) => !v)}
            aria-label={t("header.menu")}
            aria-expanded={open}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-border/50 bg-background lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1 px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-6">
            {signedIn && (
              <>
                <div className="mb-3 rounded-2xl border border-border/60 bg-secondary/30 p-4">
                  <div className="flex items-center gap-3">
                    <span
                      className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-full text-[15px] font-semibold text-white"
                      style={{ background: "var(--walnut)" }}
                    >
                      {user.avatarUrl ? (
                        <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        user.initial
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-foreground">
                        {user.displayName ?? t("nav.profile")}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                  <Button
                    asChild
                    size="default"
                    className="mt-4 w-full rounded-full bg-[#2B2B2B] text-base text-white hover:bg-[#2B2B2B]/90 dark:bg-[#F5F2EB] dark:text-[#171817] dark:hover:bg-white"
                  >
                    <Link to="/my-journey" onClick={() => setOpen(false)}>
                      {t("nav.myJourney")}
                    </Link>
                  </Button>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Button asChild variant="outline" className="h-11 rounded-full px-2 text-sm">
                      <Link to="/today" onClick={() => setOpen(false)}>
                        <span className="truncate">{t("nav.today")}</span>
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="h-11 rounded-full px-2 text-sm">
                      <Link to="/progress" onClick={() => setOpen(false)}>
                        <span className="truncate">{t("nav.progress")}</span>
                      </Link>
                    </Button>
                  </div>
                </div>
                <div className="-mx-5 mb-3 h-px bg-border/30 sm:-mx-6" />
              </>
            )}

            {nav.map((n) => {
              const active = n.type === "route" && pathname === n.href;
              return (
                <div key={n.href} className="-mx-5 sm:-mx-6">
                  {renderLink(
                    n,
                    `block rounded-lg px-4 py-3 text-base transition ${
                      active
                        ? "bg-secondary/60 font-medium text-foreground"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`,
                    () => setOpen(false),
                  )}
                  <div className="h-px bg-border/30" />
                </div>
              );
            })}

            <div className="-mx-5 sm:-mx-6">
              <button
                type="button"
                role="switch"
                aria-checked={isDark}
                onClick={() => setMode(isDark ? "light" : "dark")}
                className="flex h-12 w-full items-center gap-3 px-5 text-base text-muted-foreground transition hover:bg-secondary hover:text-foreground sm:px-6"
              >
                {isDark ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
                <span className="flex-1 text-left">{t("header.darkMode")}</span>
                <span
                  aria-hidden
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                    isDark ? "bg-primary" : "bg-border"
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-background shadow-sm transition-transform ${
                      isDark ? "translate-x-5" : ""
                    }`}
                  />
                </span>
              </button>
              <div className="h-px bg-border/30" />
            </div>

            <div className="mt-2 flex flex-col">
              {signedIn ? (
                <>
                  <div className="-mx-5 sm:-mx-6">
                    <Button
                      asChild
                      variant="ghost"
                      size="default"
                      className="h-12 w-full justify-start gap-3 rounded-none px-5 text-base text-muted-foreground hover:text-foreground sm:px-6"
                    >
                      <Link to="/profile" onClick={() => setOpen(false)}>
                        <User className="h-5 w-5" />
                        {t("nav.profile")}
                      </Link>
                    </Button>
                    <div className="h-px bg-border/30" />
                  </div>
                  <div className="-mx-5 sm:-mx-6">
                    <Button
                      asChild
                      variant="ghost"
                      size="default"
                      className="h-12 w-full justify-start gap-3 rounded-none px-5 text-base text-muted-foreground hover:text-foreground sm:px-6"
                    >
                      <Link to="/settings" onClick={() => setOpen(false)}>
                        <Settings className="h-5 w-5" />
                        {t("nav.settings")}
                      </Link>
                    </Button>
                    <div className="h-px bg-border/30" />
                  </div>
                  <div className="-mx-5 sm:-mx-6">
                    <Button
                      variant="ghost"
                      size="default"
                      onClick={() => void handleSignOut()}
                      className="h-12 w-full justify-start gap-3 rounded-none px-5 text-base text-muted-foreground hover:text-foreground sm:px-6"
                    >
                      <LogOut className="h-5 w-5" />
                      {t("auth.signOut")}
                    </Button>
                    <div className="h-px bg-border/30" />
                  </div>
                </>
              ) : (
                <>
                  <div className="-mx-5 px-5 py-2 sm:-mx-6 sm:px-6">
                    <Button
                      asChild
                      size="default"
                      className="h-12 w-full rounded-full bg-[#2B2B2B] text-base text-white hover:bg-[#2B2B2B]/90"
                    >
                      <Link to="/signup">{t("cta.startFree")}</Link>
                    </Button>
                  </div>
                  <div className="-mx-5 sm:-mx-6">
                    <Button
                      asChild
                      variant="ghost"
                      size="default"
                      className="h-12 w-full text-base text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <Link to="/signin">{t("cta.signin")}</Link>
                    </Button>
                    <div className="h-px bg-border/30" />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
