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
import { PAST_SLOT, SLOT_TAKEN, useAutoCare } from "@/lib/autocare-store";
import {
  bookingDays,
  formatTimeLabel,
  isDayAvailable,
  isSlotAvailable,
} from "@/lib/booking-availability";
import { formatDate, formatShortDate, type Booking } from "@/lib/autocare-data";
import { cn } from "@/lib/utils";

/**
 * Pick a new date and time for an existing pending/confirmed booking.
 *
 * Availability comes from the shared booking-availability module, the same
 * source the booking flow's date/time step reads, so a slot offered in one
 * dialog is offered in the other. This file previously carried its own copy of
 * the hash and day-window logic, which had already drifted.
 */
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
  /** Blocks a second submit while the new slot is being claimed. */
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    setDate(undefined);
    setTime(undefined);
  }, [booking?.id]);

  // Deliberately not memoised: this dialog stays mounted, and a cached day list
  // would still be offering yesterday's dates in a tab left open overnight.
  const days = bookingDays();
  const provider = providers.find((p) => p.id === booking?.providerId);

  const dayAvailable = (d: string) => isDayAvailable(provider, d);
  const slotAvailable = (d: string, t: string) => isSlotAvailable(provider, d, t);

  return (
    <Dialog open={!!booking} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto sm:w-full">
        <DialogHeader>
          <DialogTitle>Reschedule booking</DialogTitle>
          <DialogDescription>
            {booking
              ? `${booking.service} · currently ${formatDate(booking.date)} at ${formatTimeLabel(booking.time)}`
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
                      // The 24-hour value is what gets selected, checked for
                      // availability and written; only the label is formatted.
                      onClick={() => setTime(t)}
                      className={cn(
                        "min-h-11 rounded-xl border text-sm",
                        !avail && "cursor-not-allowed line-through opacity-40",
                        t === time
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-surface",
                      )}
                    >
                      {formatTimeLabel(t)}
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
            disabled={!date || !time || moving}
            aria-busy={moving}
            onClick={async () => {
              if (!booking || !date || !time || moving) return;
              setMoving(true);
              try {
                await rescheduleBooking(booking.id, date, time);
              } catch (err) {
                // The booking keeps its original slot. Stay open so the user can
                // pick again against freshly evaluated availability.
                const reason = err instanceof Error ? err.message : "";
                setTime(undefined);
                if (reason === SLOT_TAKEN) {
                  toast.error("That time slot was just booked", {
                    description: "Please choose another time.",
                  });
                } else if (reason === PAST_SLOT) {
                  setDate(undefined);
                  toast.error("That appointment time has already passed", {
                    description: "Please choose a later date and time.",
                  });
                } else {
                  toast.error("We couldn't reschedule your booking", {
                    description: "Check your connection and try again.",
                  });
                }
                return;
              } finally {
                setMoving(false);
              }
              onOpenChange(false);
              toast.success("Booking rescheduled", {
                description: `${formatDate(date)} at ${formatTimeLabel(time)}`,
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
