import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MailCheck, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/site/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/hooks/use-prefs";
import { supabase } from "@/integrations/supabase/client";
import { adminSignupInput } from "@/lib/admin-signup";

export const Route = createFileRoute("/admin-signup")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Administrator sign-up — Crownwealth Bank" },
      { name: "description", content: "Create and verify the owner's sign-in before separate sole-administrator approval." },
      { property: "og:title", content: "Administrator sign-up — Crownwealth Bank" },
      { property: "og:description", content: "Create and verify your sign-in. Administrator access requires separate approval." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminSignupPage,
});

function AdminSignupPage() {
  const t = useT();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [verification, setVerification] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = adminSignupInput.safeParse({ email: email.trim(), password, confirmPassword });
    if (!parsed.success) {
      toast.error(t(parsed.error.issues[0]?.message ?? "Please check the form."));
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) throw error;
      setSentTo(parsed.data.email);
      setPassword("");
      setConfirmPassword("");
      if (data.session) setVerification(t("Your email is verified. Sole-administrator access still requires separate approval."));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("Unable to create your sign-in. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function checkVerification() {
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.getUser();
      if (data.user?.email_confirmed_at) {
        setVerification(t("Verified sign-in: {email}. Tell the site owner which email is verified so it can be checked for sole-administrator approval.", { email: data.user.email ?? "" }));
      } else {
        if (error && error.name !== "AuthSessionMissingError") throw error;
        setVerification(t("No verified sign-in is active here. Open the confirmation link, then sign in with your chosen email and return to this page."));
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("Unable to check verification. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title={t("Administrator sign-up")} subtitle={t("For the site owner's chosen email. No customer banking application is required.")}>
      <div className="mb-5 rounded-xl border border-border bg-accent p-4 text-sm text-accent-foreground">
        <ShieldCheck className="mb-2 size-5" aria-hidden="true" />
        <p>{t("Signing up or verifying an email does not grant administrator access. The site allows only one administrator, assigned separately after the chosen email is verified.")}</p>
      </div>
      {sentTo ? (
        <div role="status" className="space-y-3 rounded-xl bg-secondary p-4 text-sm">
          <MailCheck className="size-7 text-primary" aria-hidden="true" />
          <h2 className="text-lg font-bold">{t("Check your email")}</h2>
          <p className="break-words">{t("If this email can be registered, a confirmation link will be sent to {email}.", { email: sentTo })}</p>
          <p>{t("Check your inbox and junk or spam folder. If you already have an account, sign in instead.")}</p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-email">{t("Chosen administrator email")}</Label>
            <Input id="admin-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-password">{t("Password")}</Label>
            <Input id="admin-password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required value={password} onChange={(event) => setPassword(event.target.value)} />
            <p className="text-xs text-muted-foreground">{t("Use at least 8 characters.")}</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="admin-confirm">{t("Confirm password")}</Label>
            <Input id="admin-confirm" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
          </div>
          <Button type="submit" disabled={busy} className="h-11 w-full rounded-full bg-brand">
            {busy ? t("Creating sign-in…") : t("Create administrator sign-in")}
          </Button>
        </form>
      )}
      <h2 className="mt-6 font-bold">{t("Before administrator access is granted")}</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
        <li>{t("Register with the email chosen by the site owner.")}</li>
        <li>{t("Open the confirmation email and click its verification link. Then sign in with the same email.")}</li>
        <li>{t("Tell the site owner verification is complete. The verified email and single-administrator limit must be checked before access is assigned.")}</li>
        <li>{t("After approval, use Admin access on the homepage to open the administrator dashboard.")}</li>
      </ol>
      <Button variant="outline" disabled={busy} onClick={checkVerification} className="mt-5 w-full rounded-full">{t("Check my verification")}</Button>
      {verification ? <p role="status" className="mt-3 break-words rounded-xl bg-accent p-4 text-sm text-accent-foreground">{verification}</p> : null}
      <p className="mt-5 text-center text-sm text-muted-foreground">
        {t("Already registered?")} <Link to="/auth" className="font-semibold text-primary hover:underline">{t("Sign in")}</Link>
      </p>
      <p className="mt-3 text-center text-sm">
        <Link to="/auth" search={{ mode: "forgot" }} className="font-semibold text-primary hover:underline">{t("Forgot password?")}</Link>
      </p>
    </AuthShell>
  );
}