import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { RoutePending } from "@/components/site/RouteStates";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { adminContentQuery } from "@/lib/admin";
import { errorText } from "@/lib/bank";

export interface FieldDef {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "money" | "bool" | "lines" | "select";
  options?: string[];
  hint?: string;
}

export interface ContentDef {
  table: string;
  title: string;
  singular: string;
  description: string;
  titleKey: string;
  subtitleKey?: string;
  fields: FieldDef[];
}

type Row = Record<string, unknown>;

function display(v: unknown): string {
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return "";
}
type FormState = Record<string, string | boolean>;

function toForm(fields: FieldDef[], row: Row | null): FormState {
  const state: FormState = {};
  for (const f of fields) {
    const v = row?.[f.key];
    if (f.type === "bool") state[f.key] = row ? v === true : true;
    else if (f.type === "lines") state[f.key] = Array.isArray(v) ? v.join("\n") : "";
    else if (f.type === "money") state[f.key] = typeof v === "number" ? (v / 100).toFixed(2) : "0.00";
    else if (f.type === "number") state[f.key] = typeof v === "number" ? String(v) : "0";
    else state[f.key] = typeof v === "string" ? v : (f.options?.[0] ?? "");
  }
  return state;
}

function toPayload(fields: FieldDef[], state: FormState): Record<string, Json> {
  const out: Record<string, Json> = {};
  for (const f of fields) {
    const v = state[f.key];
    if (f.type === "bool") out[f.key] = v === true;
    else if (typeof v !== "string") out[f.key] = "";
    else if (f.type === "lines") out[f.key] = v.split("\n").map((l) => l.trim()).filter(Boolean);
    else if (f.type === "money") out[f.key] = Math.round((Number(v) || 0) * 100);
    else if (f.type === "number") out[f.key] = Math.round(Number(v) || 0);
    else out[f.key] = v.trim();
  }
  return out;
}

function ItemForm({ def, row, onDone }: { def: ContentDef; row: Row | null; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState(() => toForm(def.fields, row));
  const id = typeof row?.["id"] === "string" ? row["id"] : null;

  const save = useMutation({
    mutationFn: async () => {
      const first = def.fields[0];
      if (first && String(state[first.key] ?? "").trim() === "") throw new Error(`${first.label} is required.`);
      const { error } = await supabase.rpc("admin_save_content", {
        _table: def.table,
        _data: toPayload(def.fields, state),
        ...(id ? { _id: id } : {}),
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Saved. The website shows the change within a minute.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin"] }),
        queryClient.invalidateQueries({ queryKey: ["site"] }),
      ]);
      onDone();
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <form className="max-h-[70vh] space-y-4 overflow-y-auto px-1" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      {def.fields.map((f) => {
        const fid = `f-${f.key}`;
        const v = state[f.key];
        const text = typeof v === "string" ? v : "";
        const set = (value: string | boolean) => setState((s) => ({ ...s, [f.key]: value }));
        return (
          <div key={f.key} className="space-y-1.5">
            {f.type === "bool" ? (
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor={fid}>{f.label}</Label>
                <Switch id={fid} checked={v === true} onCheckedChange={set} />
              </div>
            ) : (
              <>
                <Label htmlFor={fid}>{f.label}</Label>
                {f.type === "textarea" || f.type === "lines" ? (
                  <Textarea id={fid} rows={f.type === "lines" ? 4 : 5} value={text} onChange={(e) => set(e.target.value)} />
                ) : f.type === "select" ? (
                  <Select value={text} onValueChange={set}>
                    <SelectTrigger id={fid}><SelectValue /></SelectTrigger>
                    <SelectContent>{(f.options ?? []).map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                  </Select>
                ) : (
                  <Input id={fid} inputMode={f.type === "text" ? "text" : "decimal"} value={text} onChange={(e) => set(e.target.value)} />
                )}
              </>
            )}
            {f.hint ? <p className="text-xs text-muted-foreground">{f.hint}</p> : null}
          </div>
        );
      })}
      <Button type="submit" disabled={save.isPending} className="h-10 w-full rounded-full bg-brand">Save</Button>
    </form>
  );
}

export function ContentEditor({ def }: { def: ContentDef }) {
  const queryClient = useQueryClient();
  const { data: rows, isPending, error } = useQuery(adminContentQuery(def.table));
  const [editing, setEditing] = useState<{ row: Row | null } | null>(null);

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("admin_delete_content", { _table: def.table, _id: id });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success("Deleted.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin"] }),
        queryClient.invalidateQueries({ queryKey: ["site"] }),
      ]);
    },
    onError: (e) => toast.error(errorText(e)),
  });

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <p className="text-sm text-muted-foreground">{def.description}</p>
        <Button className="rounded-full bg-brand" onClick={() => setEditing({ row: null })}><Plus /> Add {def.singular}</Button>
      </div>
      {isPending ? <RoutePending /> : null}
      {error ? <p role="alert" className="mt-4 text-sm text-destructive">{errorText(error)}</p> : null}
      {rows && rows.length === 0 ? <p className="mt-4 rounded-2xl border border-dashed border-input p-8 text-center text-sm text-muted-foreground">Nothing here yet.</p> : null}
      <ul className="mt-4 divide-y divide-border">
        {(rows ?? []).map((row) => {
          const id = typeof row["id"] === "string" ? row["id"] : "";
          const title = display(row[def.titleKey]);
          const sub = def.subtitleKey ? row[def.subtitleKey] : null;
          return (
            <li key={id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{title}</p>
                {def.subtitleKey ? (
                  <p className="truncate text-xs text-muted-foreground">{display(sub) || "— not set —"}</p>
                ) : null}
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" aria-label={`Edit ${title}`} onClick={() => setEditing({ row })}><Pencil /></Button>
                <Button variant="ghost" size="icon" aria-label={`Delete ${title}`} disabled={remove.isPending}
                  onClick={() => { if (window.confirm(`Delete "${title}"?`)) remove.mutate(id); }}>
                  <Trash2 />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <Dialog open={editing !== null} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent className="rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing?.row ? "Edit" : "Add"} {def.singular}</DialogTitle>
            <DialogDescription>Changes are recorded in the audit log.</DialogDescription>
          </DialogHeader>
          {editing ? <ItemForm def={def} row={editing.row} onDone={() => setEditing(null)} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
