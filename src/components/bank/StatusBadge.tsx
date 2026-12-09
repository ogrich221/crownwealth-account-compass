import { cn } from "@/lib/utils";

const TONES: Record<string, string> = {
  completed: "bg-success/15 text-success",
  active: "bg-success/15 text-success",
  approved: "bg-success/15 text-success",
  answered: "bg-success/15 text-success",
  pending: "bg-warning-soft text-foreground",
  open: "bg-warning-soft text-foreground",
  incomplete: "bg-secondary text-muted-foreground",
  closed: "bg-secondary text-muted-foreground",
  flagged: "bg-destructive/10 text-destructive",
  rejected: "bg-destructive/10 text-destructive",
  suspended: "bg-destructive/10 text-destructive",
  frozen: "bg-destructive/10 text-destructive",
};

const LABELS: Record<string, string> = { flagged: "Under review", pending: "Pending" };

export function StatusBadge({ status, admin = false }: { status: string; admin?: boolean }) {
  const label = admin ? status : (LABELS[status] ?? status);
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize", TONES[status] ?? "bg-secondary text-muted-foreground")}>
      {label}
    </span>
  );
}
