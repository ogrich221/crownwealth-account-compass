import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { BadgeCheck, Check, Clock, Lock, MailCheck, Rocket, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Divider } from "@/components/site/AuthShell";
import { HistoryNav } from "@/components/site/HistoryNav";
import { Logo } from "@/components/site/Logo";
import { RoutePending } from "@/components/site/RouteStates";
import { SocialButtons } from "@/components/site/SocialButtons";
import { useSessionUser } from "@/hooks/use-session";
import { useT } from "@/hooks/use-prefs";
import { supabase } from "@/integrations/supabase/client";
import { errorText, isAdminQuery, profileQuery } from "@/lib/bank";
import { isValidPin } from "@/lib/money";
import { shouldWaitForStaffRedirect } from "@/lib/staff-access";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/open-account")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Open an Account — Crownwealth Bank" },
      { name: "description", content: "Open a Crownwealth Bank account in four steps: profile, PIN, identity, start banking." },
      { property: "og:title", content: "Open an Account — Crownwealth Bank" },
      { property: "og:description", content: "Open a Crownwealth Bank account in four steps." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OpenAccountPage,
});

const STEPS = [
  { label: "Profile", Icon: UserPlus },
  { label: "PIN", Icon: Lock },
  { label: "Identity", Icon: BadgeCheck },
  { label: "Start", Icon: Rocket },
];

const profileSchema = z.object({
  full_name: z.string().trim().min(3, "Enter your full legal name").max(100),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone number"),
  country: z.string().trim().min(2, "Enter your country of residence").max(60),
});
const signupSchema = profileSchema.extend({
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Use at least 8 characters").max(72),
});
const identitySchema = z.object({
  date_of_birth: z.string().refine((d) => {
    const t = Date.parse(d);
    return !Number.isNaN(t) && Date.now() - t >= 18 * 365.25 * 24 * 3600 * 1000;
  }, "You must be at least 18 years old"),
  address: z.string().trim().min(8, "Enter your full residential address").max(200),
  id_type: z.string().min(1, "Choose an identity document"),
});

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form.";
}

function Progress({ step }: { step: number }) {
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label="Application progress">
      {STEPS.map(({ label, Icon }, i) => {
        const done = i < step;
        const current = i === step;
        return (
          <li key={label} aria-current={current ? "step" : undefined}>
            <div className={cn("h-1.5 rounded-full transition-colors duration-500", done || current ? "bg-brand" : "bg-secondary")} />
            <div className={cn("mt-2 flex items-center gap-1.5 text-xs font-semibold", done || current ? "text-foreground" : "text-muted-foreground")}>
              <span className={cn("grid size-6 shrink-0 place-items-center rounded-full", done ? "bg-success text-primary-foreground" : current ? "bg-primary text-primary-foreground" : "bg-secondary")}>
                {done ? <Check className="size-3.5" aria-hidden="true" /> : <Icon className="size-3.5" aria-hidden="true" />}
              </span>
              <span className="truncate">{label}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Field({ id, label, ...props }: { id: string; label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...props} />
    </div>
  );
}

function SignupStep() {
  const t = useT();
  const [form, setForm] = useState({ full_name: "", email: "", phone: "", country: "", password: "" });
  const [agree, setAgree] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = signupSchema.safeParse(form);
    if (!parsed.success) {
      toast.error(firstIssue(parsed.error));
      return;
    }
    if (!agree) {
      toast.error("Please confirm you have read the legal disclosures and pricing terms.");
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/open-account`,
        data: { full_name: parsed.data.full_name, phone: parsed.data.phone, country: parsed.data.country },
      },
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (!data.session) setSentTo(parsed.data.email);
  }

  if (sentTo) {
    return (
      <div role="status" className="text-center">
        <MailCheck className="mx-auto size-10 text-primary" aria-hidden="true" />
        <h2 className="mt-3 text-xl font-bold">Confirm your email</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          We sent a confirmation link to <strong className="text-foreground">{sentTo}</strong>. Open it to
          continue with step 2. Check your spam folder if it doesn't arrive.
        </p>
      </div>
    );
  }

  return (
    <>
      <h2 className="text-xl font-bold">Create Your Profile</h2>
      <p className="mt-1 text-sm text-muted-foreground">Use your details exactly as they appear on your ID.</p>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <Field id="full_name" label="Full legal name" autoComplete="name" value={form.full_name} onChange={set("full_name")} />
        <Field id="email" label="Email address" type="email" autoComplete="email" value={form.email} onChange={set("email")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="phone" label="Phone number" type="tel" autoComplete="tel" placeholder="+1 555 010 0100" value={form.phone} onChange={set("phone")} />
          <Field id="country" label="Country of residence" autoComplete="country-name" value={form.country} onChange={set("country")} />
        </div>
        <Field id="password" label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} />
        <label className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground">
          <Checkbox checked={agree} onCheckedChange={(v) => setAgree(v === true)} className="mt-0.5" />
          <span>
            I have read and agree to the{" "}
            <Link to="/legal" hash="disclosures" className="font-medium text-primary hover:underline">legal disclosures</Link>{" "}
            and the fees shown on the <Link to="/" hash="pricing" className="font-medium text-primary hover:underline">pricing section</Link>.
          </span>
        </label>
        <Button type="submit" disabled={busy} className="h-11 w-full rounded-full bg-brand shadow-elegant">
          {busy ? "Creating…" : "Continue"}
        </Button>
      </form>
      <Divider label="or" />
      <SocialButtons returnPath="/open-account" />
      <p className="mt-5 text-center text-sm text-muted-foreground">
        Already started? <Link to="/auth" className="font-semibold text-primary hover:underline">Login</Link>
      </p>
      <p className="mt-3 text-center text-sm">
        <Link to="/auth" search={{ mode: "forgot" }} className="font-semibold text-primary hover:underline">{t("Forgot password?")}</Link>
      </p>
    </>
  );
}

function ProfileStep({ initial, onDone }: { initial: { full_name: string; phone: string; country: string }; onDone: () => void }) {
  const [form, setForm] = useState(initial);
  const user = useSessionUser();
  const save = useMutation({
    mutationFn: async () => {
      const parsed = profileSchema.safeParse(form);
      if (!parsed.success) throw new Error(firstIssue(parsed.error));
      if (!user) throw new Error("Please sign in again.");
      const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: onDone,
    onError: (e) => toast.error(errorText(e)),
  });
  return (
    <>
      <h2 className="text-xl font-bold">Create Your Profile</h2>
      <p className="mt-1 text-sm text-muted-foreground">A few details to finish your profile.</p>
      <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <Field id="full_name" label="Full legal name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
        <Field id="phone" label="Phone number" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <Field id="country" label="Country of residence" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
        <Button type="submit" disabled={save.isPending} className="h-11 w-full rounded-full bg-brand">Continue</Button>
      </form>
    </>
  );
}

function PinStep({ onDone }: { onDone: () => void }) {
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const save = useMutation({
    mutationFn: async () => {
      if (!isValidPin(pin)) throw new Error("Your PIN must be 4 to 6 digits.");
      if (pin !== confirm) throw new Error("The two PINs don't match.");
      const { error } = await supabase.rpc("set_pin", { _pin: pin });
      if (error) throw error;
    },
    onSuccess: onDone,
    onError: (e) => toast.error(errorText(e)),
  });
  return (
    <>
      <h2 className="text-xl font-bold">Secure Your PIN</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Your PIN confirms every deposit request, withdrawal and transfer. It is stored scrambled, so
        nobody at Crownwealth can read it. Five wrong attempts lock it for 15 minutes.
      </p>
      <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <Field id="pin" label="Transaction PIN (4–6 digits)" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
        <Field id="pin-confirm" label="Confirm PIN" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value.replace(/\D/g, ""))} />
        <Button type="submit" disabled={save.isPending} className="h-11 w-full rounded-full bg-brand">Save PIN and continue</Button>
      </form>
    </>
  );
}

function IdentityStep({ onDone }: { onDone: () => void }) {
  const user = useSessionUser();
  const [form, setForm] = useState({ date_of_birth: "", address: "", id_type: "" });
  const save = useMutation({
    mutationFn: async () => {
      const parsed = identitySchema.safeParse(form);
      if (!parsed.success) throw new Error(firstIssue(parsed.error));
      if (!user) throw new Error("Please sign in again.");
      const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);
      if (error) throw error;
      const submitted = await supabase.rpc("submit_application");
      if (submitted.error) throw submitted.error;
    },
    onSuccess: onDone,
    onError: (e) => toast.error(errorText(e)),
  });
  return (
    <>
      <h2 className="text-xl font-bold">Verify Your Identity</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Our team reviews these details before approving your account. Automatic document checks
        will be added once an identity verification provider is connected, so we don't collect
        document numbers or photos yet.
      </p>
      <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <Field id="dob" label="Date of birth" type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
        <Field id="address" label="Residential address" autoComplete="street-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <div className="space-y-1.5">
          <Label htmlFor="id-type">Identity document you hold</Label>
          <Select value={form.id_type} onValueChange={(v) => setForm({ ...form, id_type: v })}>
            <SelectTrigger id="id-type"><SelectValue placeholder="Choose a document" /></SelectTrigger>
            <SelectContent>
              {["Passport", "National ID card", "Driver's licence"].map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" disabled={save.isPending} className="h-11 w-full rounded-full bg-brand">Submit application</Button>
      </form>
    </>
  );
}

function FinalStep({ status }: { status: string }) {
  if (status === "active") {
    return (
      <div className="text-center">
        <Rocket className="mx-auto size-10 text-primary" aria-hidden="true" />
        <h2 className="mt-3 text-xl font-bold">Start Banking</h2>
        <p className="mt-2 text-sm text-muted-foreground">Your application is approved. Your dashboard is ready.</p>
        <Button asChild className="mt-5 h-11 rounded-full bg-brand px-7 shadow-elegant"><Link to="/dashboard">Go to my dashboard</Link></Button>
      </div>
    );
  }
  const message =
    status === "pending"
      ? "Thank you. Your application is with our team for review. We'll update this page as soon as there is a decision."
      : status === "rejected"
        ? "We weren't able to approve your application. Please contact support for more information."
        : "Your account is currently suspended. Please contact support.";
  return (
    <div role="status" className="text-center">
      <Clock className="mx-auto size-10 text-primary" aria-hidden="true" />
      <h2 className="mt-3 text-xl font-bold">{status === "pending" ? "Application under review" : "Application update"}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{message}</p>
      <Button asChild variant="outline" className="mt-5 h-11 rounded-full px-7"><Link to="/dashboard">Open my dashboard</Link></Button>
    </div>
  );
}

function OpenAccountPage() {
  const hydrated = useHydrated();
  const user = useSessionUser();
  const queryClient = useQueryClient();
  const { data: profile, isPending } = useQuery({ ...profileQuery, enabled: user !== null });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["profile"] });
  // The administrator is staff and never opens a customer account.
  const navigate = useNavigate();
  const { data: isAdmin, isPending: isAdminPending } = useQuery({ ...isAdminQuery, enabled: user !== null });
  useEffect(() => {
    if (isAdmin) void navigate({ to: "/admin", replace: true });
  }, [isAdmin, navigate]);

  let step = 0;
  let body = hydrated ? <SignupStep /> : <RoutePending />;
  if (user) {
    if (shouldWaitForStaffRedirect(true, isAdmin, isAdminPending) || isPending) {
      body = <RoutePending />;
    } else if (!profile) {
      body = <p role="alert" className="text-sm text-destructive">We couldn't load your profile. Please refresh the page.</p>;
    } else if (!profile.full_name || !profile.phone || !profile.country) {
      body = <ProfileStep initial={{ full_name: profile.full_name ?? "", phone: profile.phone ?? "", country: profile.country ?? "" }} onDone={refresh} />;
    } else if (!profile.has_pin) {
      step = 1;
      body = <PinStep onDone={refresh} />;
    } else if (profile.status === "incomplete") {
      step = 2;
      body = <IdentityStep onDone={refresh} />;
    } else {
      step = profile.status === "active" ? 4 : 3;
      body = <FinalStep status={profile.status} />;
    }
  }

  return (
    <div className="min-h-screen bg-soft px-4 py-10">
      <div className="mx-auto w-full max-w-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/" aria-label="Crownwealth Bank home" className="inline-block"><Logo /></Link>
          <HistoryNav />
        </div>
        <h1 className="mt-8 text-3xl font-extrabold">Open an Account in Four Steps.</h1>
        <div className="mt-6"><Progress step={step} /></div>
        <div key={step} className="mt-6 animate-in fade-in slide-in-from-bottom-2 rounded-3xl border border-border bg-card p-6 shadow-soft duration-500 sm:p-8">
          {body}
        </div>
      </div>
    </div>
  );
}
