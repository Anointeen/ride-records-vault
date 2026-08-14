import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Meter, StatusBadge } from "@/components/autocare/ui";
import type { VehicleHealth } from "@/lib/autocare-store";

export function HealthScoreDialog({
  open,
  onOpenChange,
  health,
  vehicleName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  health: VehicleHealth;
  vehicleName: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] w-[calc(100vw-1.5rem)] max-w-md overflow-y-auto sm:w-full">
        <DialogHeader>
          <DialogTitle>Why is my vehicle rated {health.score}/100?</DialogTitle>
          <DialogDescription>{vehicleName} · estimated health indicator</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <StatusBadge status={health.status} />
          <ul className="space-y-3">
            {health.rows.map((r) => (
              <li key={r.label}>
                <div className="mb-1.5 grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
                  <span className="truncate text-sm">{r.label}</span>
                  <span className="text-sm font-medium">
                    {r.score}/{r.max}
                  </span>
                </div>
                <Meter
                  value={(r.score / r.max) * 100}
                  status={
                    r.score / r.max >= 0.85
                      ? "good"
                      : r.score / r.max >= 0.6
                        ? "attention"
                        : "overdue"
                  }
                />
                <p className="mt-1 text-[11px] text-muted-foreground">{r.detail}</p>
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 border-t border-border pt-3">
            <span className="text-sm font-semibold">Overall</span>
            <span className="text-sm font-semibold">{health.score}/100</span>
          </div>

          {health.recommendations.length ? (
            <div className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-xs font-semibold">How to improve</p>
              <ul className="mt-2 space-y-1.5">
                {health.recommendations.map((r) => (
                  <li key={r} className="text-xs text-muted-foreground">
                    • {r}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="text-[11px] text-muted-foreground">
            This score is an estimated vehicle health indicator based on your recorded data — it is
            not a professional mechanical diagnosis.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
