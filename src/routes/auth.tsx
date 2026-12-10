import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell, Divider } from "@/components/site/AuthShell";
import { SocialButtons } from "@/components/site/SocialButtons";
import { useSessionUser } from "@/hooks/use-session";
import { useT } from "@/hooks/use-prefs";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { mode?: string } =>
    typeof search["mode"] === "string" ? { mode: search["mode"] } : {},
  head: () => ({
    meta: [
      { title: "Login — Crownwealth Bank" },
      { name: "description", content: "Sign in to your Crownwealth Bank dashboard." },
      { property: "og:title", content: "Login — Crownwealth Bank" },
      { property: "og:description", content: "Sign in to your Crownwealth Bank dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const t = useT();
  const navigate = useNavigate();
  const user = useSessionUser();
  const mode = Route.useSearch().mode === "forgot" ? "forgot" : "signin";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (user) void navigate({ to: "/dashboard", replace: true });
  }, [user, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) toast.error(error.message);
      else await navigate({ to: "/dashboard", replace: true });
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) toast.error(error.message);
      else setSent(true);
    }
    setBusy(false);
  }

  if (mode === "forgot") {
    return (
      <AuthShell title="Reset your password" subtitle="We'll email you a link to choose a new one.">
        {sent ? (
          <p role="status" className="rounded-xl bg-accent p-4 text-sm text-accent-foreground">
            If an account exists for {email}, a reset link is on its way. Check your inbox.
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email address</Label>
              <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <Button type="submit" disabled={busy} className="h-11 w-full rounded-full bg-brand">
              Send reset link
            </Button>
          </form>
        )}
        <Button asChild variant="link" className="mt-4 px-0">
          <Link to="/auth" search={{}} onClick={() => setSent(false)}>Back to login</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your Crownwealth dashboard.">
      <SocialButtons returnPath="/auth" />
      <Divider label="or use your email" />
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email address</Label>
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/auth" search={{ mode: "forgot" }} className="text-xs font-medium text-primary hover:underline">
              {t("Forgot password?")}
            </Link>
          </div>
          <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" disabled={busy} className="h-11 w-full rounded-full bg-brand shadow-elegant">
          {busy ? "Signing in…" : "Login"}
        </Button>
      </form>
      <p className="mt-5 text-center text-sm text-muted-foreground">
        New to Crownwealth?{" "}
        <Link to="/open-account" className="font-semibold text-primary hover:underline">
          Open an account
        </Link>
      </p>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        {t("Site owner?")}{" "}
        <Link to="/admin-signup" className="font-semibold text-primary hover:underline">
          {t("Administrator sign-up")}
        </Link>
      </p>
    </AuthShell>
  );
}
