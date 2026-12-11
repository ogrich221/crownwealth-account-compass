import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WireTransferForm } from "./WireTransferForm";
import { supabase } from "@/integrations/supabase/client";
import { errorText } from "@/lib/bank";
import { formatMoney, isValidPin, parseAmountToCents, REVIEW_THRESHOLD_CENTS } from "@/lib/money";

export type TxKind = "deposit" | "withdrawal" | "transfer" | "wire";
type LocalKind = Exclude<TxKind, "wire">;

const COPY: Record<LocalKind, { title: string; description: string; action: string }> = {
  deposit: {
    title: "Deposit",
    description: "Deposit requests are reviewed by our team before they are added to your balance.",
    action: "Request deposit",
  },
  withdrawal: {
    title: "Withdraw",
    description: "Withdrawals are reviewed by our team. The amount is held from your available balance meanwhile.",
    action: "Request withdrawal",
  },
  transfer: {
    title: "Transfer",
    description: `Send to another Crownwealth account. Transfers of ${formatMoney(REVIEW_THRESHOLD_CENTS)} or more are held for review.`,
    action: "Send transfer",
  },
};

const resultSchema = z.object({ ok: z.boolean(), error: z.string().optional(), status: z.string().optional() });

function TransactionForm({ kind, onDone }: { kind: LocalKind; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [description, setDescription] = useState("");
  const [pin, setPin] = useState("");

  const submit = useMutation({
    mutationFn: async () => {
      const cents = parseAmountToCents(amount);
      if (cents === null) throw new Error("Enter a valid amount.");
      if (kind === "transfer" && !/^CW\d{10}$/i.test(counterparty.trim())) {
        throw new Error("Enter the recipient's 12-character account number, starting with CW.");
      }
      if (!isValidPin(pin)) throw new Error("Enter your 4 to 6 digit PIN.");
      const { data, error } = await supabase.rpc("request_transaction", {
        _kind: kind,
        _amount_cents: cents,
        _description: description.trim(),
        _counterparty: counterparty.trim(),
        _pin: pin,
      });
      if (error) throw error;
      const result = resultSchema.parse(data);
      if (!result.ok) throw new Error(result.error ?? "The transaction was not accepted.");
      return result.status ?? "pending";
    },
    onSuccess: async (status) => {
      toast.success(
        status === "completed" ? "Transfer sent." : status === "flagged" ? "Transfer held for review." : "Request sent for review.",
      );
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
        <Label htmlFor="tx-amount">Amount (USD)</Label>
        <Input id="tx-amount" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>
      {kind === "transfer" ? (
        <div className="space-y-1.5">
          <Label htmlFor="tx-to">Recipient account number</Label>
          <Input id="tx-to" placeholder="CW0000000000" maxLength={12} value={counterparty} onChange={(e) => setCounterparty(e.target.value.toUpperCase())} />
        </div>
      ) : null}
      {kind === "withdrawal" ? (
        <div className="space-y-1.5">
          <Label htmlFor="tx-to">Where should it go? (optional note)</Label>
          <Input id="tx-to" maxLength={80} value={counterparty} onChange={(e) => setCounterparty(e.target.value)} />
        </div>
      ) : null}
      <div className="space-y-1.5">
        <Label htmlFor="tx-note">Description (optional)</Label>
        <Input id="tx-note" maxLength={140} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tx-pin">Transaction PIN</Label>
        <Input id="tx-pin" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
      </div>
      <Button type="submit" disabled={submit.isPending} className="h-11 w-full rounded-full bg-brand">
        {submit.isPending ? "Sending…" : COPY[kind].action}
      </Button>
    </form>
  );
}

export function TransactionDialog({ kind, onClose }: { kind: TxKind | null; onClose: () => void }) {
  return (
    <Dialog open={kind !== null} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className={kind === "wire" ? "max-h-[90vh] overflow-y-auto rounded-3xl sm:max-w-xl" : "rounded-3xl sm:max-w-md"}>
        {kind === "wire" ? (
          <>
            <DialogHeader>
              <DialogTitle>International wire transfer</DialogTitle>
              <DialogDescription>
                Send to a bank account abroad. Every wire is reviewed by our team, and the amount is held from your available balance meanwhile.
              </DialogDescription>
            </DialogHeader>
            <WireTransferForm onDone={onClose} />
          </>
        ) : kind ? (
          <>
            <DialogHeader>
              <DialogTitle>{COPY[kind].title}</DialogTitle>
              <DialogDescription>{COPY[kind].description}</DialogDescription>
            </DialogHeader>
            <TransactionForm key={kind} kind={kind} onDone={onClose} />
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
