import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAutoCare } from "@/lib/autocare-store";
import {
  formatDate,
  formatShortDate,
  isPastSlot,
  toISODate,
  todayISO,
  type Booking,
} from "@/lib/autocare-data";
import { cn } from "@/lib/utils";

/** Deterministic pseudo-availability, matching the booking flow. */
function hash(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 9973;
  return h;
}

function nextDays(count: number) {
  const out: string[] = [];
  const d = new Date(`${todayISO()}T00:00:00`);
  for (let i = 1; i <= count; i++) {
    const n = new Date(d);
    n.setDate(d.getDate() + i);
    out.push(toISODate(n));
  }
  return out;
}

/** Pick a new date and time for an existing pending/confirmed booking. */
export function RescheduleDialog({
  booking,
  onOpenChange,
}: {
  booking: Booking | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { providers, rescheduleBooking } = useAutoCare();
  const [date, setDate] = useState<string | undefined>();
  const [time, setTime] = useState<string | undefined>();

  useEffect(() => {
    setDate(undefined);
    setTime(undefined);
  }, [booking?.id]);

  // Deliberately not memoised: this dialog stays mounted, and a cached day list
  // would still be offering yesterday's dates in a tab left open overnight.
  const days = nextDays(12);
  const provider = providers.find((p) => p.id === booking?.providerId);

  const dayAvailable = (d: string) =>
    !!provider && !isPastSlot(d) && hash(provider.id + d) % 5 !== 0;
  const slotAvailable = (d: string, t: string) =>
    !!provider && !isPastSlot(d, t) && hash(provider.id + d + t) % 4 !== 0;

  return (
    <Dialog open={!!booking} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto sm:w-full">
        <DialogHeader>
          <DialogTitle>Reschedule booking</DialogTitle>
          <DialogDescription>
            {booking
              ? `${booking.service} · currently ${formatDate(booking.date)} at ${booking.time}`
              : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">New date</p>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {days.map((d) => {
                const avail = dayAvailable(d);
                return (
                  <button
                    key={d}
                    disabled={!avail}
                    onClick={() => {
                      setDate(d);
                      setTime(undefined);
                    }}
                    className={cn(
                      "min-h-16 w-20 shrink-0 rounded-xl border px-2 py-2 text-center text-xs",
                      !avail && "cursor-not-allowed opacity-40",
                      d === date
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-surface",
                    )}
                  >
                    <span className="block">{formatShortDate(d).split(",")[0]}</span>
                    <span className="block text-sm font-semibold">
                      {formatShortDate(d).split(", ")[1]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {date && provider ? (
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">New time</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {provider.slots.map((t) => {
                  const avail = slotAvailable(date, t);
                  return (
                    <button
                      key={t}
                      disabled={!avail}
                      onClick={() => setTime(t)}
                      className={cn(
                        "min-h-11 rounded-xl border text-sm",
                        !avail && "cursor-not-allowed line-through opacity-40",
                        t === time
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-surface",
                      )}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Pick a date to see available times.</p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Keep current time
          </Button>
          <Button
            disabled={!date || !time}
            onClick={() => {
              if (!booking || !date || !time) return;
              try {
                rescheduleBooking(booking.id, date, time);
              } catch {
                // The booking keeps its original slot.
                setDate(undefined);
                setTime(undefined);
                toast.error("That appointment time has already passed", {
                  description: "Please choose a later date and time.",
                });
                return;
              }
              onOpenChange(false);
              toast.success("Booking rescheduled", {
                description: `${formatDate(date)} at ${time}`,
              });
            }}
          >
            Confirm new time
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
