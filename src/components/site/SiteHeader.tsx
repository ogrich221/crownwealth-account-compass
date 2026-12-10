import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSessionUser, useSignOut } from "@/hooks/use-session";
import { useT } from "@/hooks/use-prefs";
import { msg } from "@/lib/i18n";
import { Logo } from "./Logo";
import { LanguageSelector, ThemeToggle } from "./PrefControls";

const NAV = [
  { label: msg("Personal Banking"), hash: "checking" },
  { label: msg("Payments"), hash: "bills" },
  { label: msg("Support"), hash: "faq" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const user = useSessionUser();
  const signOut = useSignOut();
  const t = useT();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <LanguageSelector />
          <Link to="/" aria-label="Crownwealth Bank home" className="min-w-0">
            <Logo />
          </Link>
        </div>
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.hash}
              to="/"
              hash={n.hash}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {t(n.label)}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
        <ThemeToggle />
        <div className="hidden items-center gap-2 lg:flex">
          <Button asChild variant="ghost" className="rounded-full">
            <Link to="/admin">{t("Admin access")}</Link>
          </Button>
          {user ? (
            <>
              <Button variant="ghost" className="rounded-full" onClick={signOut}>
                {t("Sign out")}
              </Button>
              <Button asChild className="rounded-full bg-brand shadow-elegant">
                <Link to="/dashboard">{t("My dashboard")}</Link>
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" className="rounded-full">
                <Link to="/auth">{t("Login")}</Link>
              </Button>
              <Button asChild className="rounded-full bg-brand shadow-elegant">
                <Link to="/open-account">{t("Open an Account")}</Link>
              </Button>
            </>
          )}
        </div>
        <Button
          variant="outline"
          size="icon"
          className="rounded-xl lg:hidden"
          aria-label={open ? t("Close menu") : t("Open menu")}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X /> : <Menu />}
        </Button>
        </div>
      </div>
      {open ? (
        <nav className="border-t border-border bg-background px-4 pb-5 pt-3 lg:hidden" aria-label="Mobile">
          <div className="flex flex-col">
            {NAV.map((n) => (
              <Link
                key={n.hash}
                to="/"
                hash={n.hash}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-3 text-base font-medium text-foreground hover:bg-accent"
              >
                {t(n.label)}
              </Link>
            ))}
            <Link
              to="/admin"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2 py-3 text-base font-medium text-foreground hover:bg-accent"
            >
              {t("Admin access")}
            </Link>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {user ? (
              <>
                <Button variant="outline" className="rounded-full" onClick={signOut}>
                  {t("Sign out")}
                </Button>
                <Button asChild className="rounded-full bg-brand">
                  <Link to="/dashboard">{t("My dashboard")}</Link>
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="outline" className="rounded-full">
                  <Link to="/auth">{t("Login")}</Link>
                </Button>
                <Button asChild className="rounded-full bg-brand">
                  <Link to="/open-account">{t("Open an Account")}</Link>
                </Button>
              </>
            )}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
