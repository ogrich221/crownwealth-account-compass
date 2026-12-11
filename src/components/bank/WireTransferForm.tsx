import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { errorText } from "@/lib/bank";
import { isValidPin, parseAmountToCents } from "@/lib/money";
import { wireSchema } from "@/lib/wire";

const resultSchema = z.object({ ok: z.boolean(), error: z.string().optional() });

const FIELDS = [
  ["recipient_name", "Recipient full name", "name"],
  ["account", "Recipient account number or IBAN", "off"],
  ["bank_name", "Recipient bank name", "off"],
  ["swift", "SWIFT/BIC code", "off"],
  ["country", "Recipient bank country", "country-name"],
] as const;

export function WireTransferForm({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [details, setDetails] = useState({ recipient_name: "", account: "", bank_name: "", swift: "", country: "", bank_address: "" });
  const [description, setDescription] = useState("");
  const [pin, setPin] = useState("");

  const submit = useMutation({
    mutationFn: async () => {
      const cents = parseAmountToCents(amount);
      if (cents === null) throw new Error("Enter a valid amount.");
      const parsed = wireSchema.safeParse(details);
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check the recipient details.");
      if (!isValidPin(pin)) throw new Error("Enter your 4 to 6 digit PIN.");
      const wire = parsed.data;
      const { data, error } = await supabase.rpc("request_wire_transfer", {
        _amount_cents: cents,
        _description: description.trim(),
        _pin: pin,
        _recipient_name: wire.recipient_name,
        _bank_name: wire.bank_name,
        _bank_address: wire.bank_address,
        _swift: wire.swift,
        _account: wire.account,
        _country: wire.country,
      });
      if (error) throw error;
      const result = resultSchema.parse(data);
      if (!result.ok) throw new Error(result.error ?? "The wire transfer was not accepted.");
    },
    onSuccess: async () => {
      toast.success("Wire transfer sent for review.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["account"] }),
        queryClient.invalidateQueries({ queryKey: ["transactions"] }),
      ]);
      onDone();
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit.mutate(); }}>
      <div className="space-y-1.5">
        <Label htmlFor="wire-amount">Amount (USD)</Label>
        <Input id="wire-amount" inputMode="decimal" placeholder="0.00" required value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map(([key, label, autoComplete]) => (
          <div key={key} className="min-w-0 space-y-1.5">
            <Label htmlFor={`wire-${key}`}>{label}</Label>
            <Input id={`wire-${key}`} required maxLength={100} autoComplete={autoComplete} value={details[key]} onChange={(e) => setDetails({ ...details, [key]: e.target.value })} />
          </div>
        ))}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="wire-bank_address">Recipient bank address</Label>
        <Textarea
          id="wire-bank_address"
          required
          rows={2}
          maxLength={200}
          placeholder="Street, city, postal code"
          value={details.bank_address}
          onChange={(e) => setDetails({ ...details, bank_address: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="wire-note">Description (optional)</Label>
        <Input id="wire-note" maxLength={140} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="wire-pin">Transaction PIN</Label>
        <Input id="wire-pin" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
      </div>
      <Button type="submit" disabled={submit.isPending} className="h-11 w-full rounded-full bg-brand">
        {submit.isPending ? "Sending…" : "Request wire transfer"}
      </Button>
    </form>
  );
}
