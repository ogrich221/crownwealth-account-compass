import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { showError } from "@/lib/notify";
import { z } from "zod";
import { ProfilePictureEditor } from "@/components/bank/ProfilePicture";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery } from "@/lib/bank";
import { isValidPin } from "@/lib/money";

export const Route = createFileRoute("/_authenticated/dashboard/settings")({
  staticData: { sitemap: false },
  component: SettingsPage,
});

const okSchema = z.object({ ok: z.boolean(), error: z.string().optional() });

function SettingsPage() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ full_name: profile?.full_name ?? "", phone: profile?.phone ?? "", country: profile?.country ?? "", address: profile?.address ?? "" });
  const [pw, setPw] = useState({ current: "", next: "" });
  const [pin, setPin] = useState({ current: "", next: "" });

  const saveProfile = useMutation({
    mutationFn: async () => {
      if (!profile) throw new Error("Profile not found.");
      if (form.full_name.trim().length < 3) throw new Error("Enter your full legal name.");
      const { error } = await supabase.from("profiles").update({
        full_name: form.full_name.trim(), phone: form.phone.trim(), country: form.country.trim(), address: form.address.trim(),
      }).eq("id", profile.id);
      if (error) throw error;
    },
    onSuccess: async () => { toast.success("Profile saved."); await queryClient.invalidateQueries({ queryKey: ["profile"] }); },
    onError: showError,
  });
  const savePassword = useMutation({
    mutationFn: async () => {
      if (pw.next.length < 8) throw new Error("Use at least 8 characters for the new password.");
      const { error } = await supabase.auth.updateUser({ password: pw.next, current_password: pw.current });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Password changed."); setPw({ current: "", next: "" }); },
    onError: showError,
  });
  const savePin = useMutation({
    mutationFn: async () => {
      if (!isValidPin(pin.next)) throw new Error("Your new PIN must be 4 to 6 digits.");
      const { data, error } = await supabase.rpc("set_pin", { _pin: pin.next, _current_pin: pin.current });
      if (error) throw error;
      const result = okSchema.parse(data);
      if (!result.ok) throw new Error(result.error ?? "PIN was not changed.");
    },
    onSuccess: () => { toast.success("PIN changed."); setPin({ current: "", next: "" }); },
    onError: showError,
  });

  const card = "rounded-3xl border border-border bg-card p-6 shadow-soft";
  return (
    <>
      <section className={card}>
        <h1 className="text-2xl font-extrabold">Profile Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Signed in as {profile?.email}</p>
        {profile ? <ProfilePictureEditor userId={profile.id} path={profile.avatar_path} name={profile.full_name} /> : null}
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); saveProfile.mutate(); }}>
          {([["full_name", "Full legal name"], ["phone", "Phone number"], ["country", "Country of residence"], ["address", "Residential address"]] as const).map(([key, label]) => (
            <div key={key} className="space-y-1.5">
              <Label htmlFor={key}>{label}</Label>
              <Input id={key} value={form[key]} maxLength={200} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
            </div>
          ))}
          <Button type="submit" disabled={saveProfile.isPending} className="h-10 rounded-full bg-brand sm:col-span-2 sm:w-fit sm:px-7">Save profile</Button>
        </form>
      </section>

      <section className={card}>
        <h2 className="text-xl font-extrabold">Security Settings</h2>
        <div className="mt-5 grid gap-8 md:grid-cols-2">
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); savePassword.mutate(); }}>
            <h3 className="text-sm font-bold">Change password</h3>
            <div className="space-y-1.5">
              <Label htmlFor="pw-current">Current password</Label>
              <Input id="pw-current" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pw-next">New password</Label>
              <Input id="pw-next" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
            </div>
            <Button type="submit" variant="outline" disabled={savePassword.isPending} className="rounded-full">Update password</Button>
          </form>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); savePin.mutate(); }}>
            <h3 className="text-sm font-bold">Change transaction PIN</h3>
            <div className="space-y-1.5">
              <Label htmlFor="pin-current">Current PIN</Label>
              <Input id="pin-current" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={pin.current} onChange={(e) => setPin({ ...pin, current: e.target.value.replace(/\D/g, "") })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pin-next">New PIN (4–6 digits)</Label>
              <Input id="pin-next" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={pin.next} onChange={(e) => setPin({ ...pin, next: e.target.value.replace(/\D/g, "") })} />
            </div>
            <Button type="submit" variant="outline" disabled={savePin.isPending} className="rounded-full">Update PIN</Button>
          </form>
        </div>
      </section>
    </>
  );
}
