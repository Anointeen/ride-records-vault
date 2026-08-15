import { useState } from "react";
import { CalendarDays, CalendarX2, Check, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/autocare/ui";
import {
  BOOKING_WINDOW_DAYS,
  bookingDays,
  groupSlots,
  hasOpenSlots,
  isDayAvailable,
  isSlotAvailable,
  lastBookableDay,
  nextOpenDay,
  formatTimeLabel,
} from "@/lib/booking-availability";
import { formatLongDate, toISODate, todayISO, type Provider } from "@/lib/autocare-data";
import { cn } from "@/lib/utils";

/* --------------------------------- loading -------------------------------- */

function AvailabilitySkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading appointment availability…</span>
      <div className="flex gap-2 overflow-hidden md:hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-[68px] w-[64px] shrink-0 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-[minmax(0,17.5rem)_minmax(0,1fr)]">
        <Skeleton className="hidden h-[300px] w-full rounded-2xl md:block" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-40" />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- date strip ------------------------------- */

function DateCard({
  date,
  selected,
  available,
  onSelect,
}: {
  date: string;
  selected: boolean;
  available: boolean;
  onSelect: () => void;
}) {
  const d = new Date(`${date}T00:00:00`);
  const weekday = d.toLocaleDateString("en-GB", { weekday: "short" });
  const dayNumber = d.getDate();

  return (
    <button
      type="button"
      disabled={!available}
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${formatLongDate(date)}${available ? "" : ", no appointments"}`}
      className={cn(
        "flex min-h-[68px] w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl border transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        selected
          ? "border-primary bg-primary text-primary-foreground shadow-elevated"
          : available
            ? "border-border bg-surface text-foreground hover:border-primary/50 hover:bg-accent"
            : "cursor-not-allowed border-border/60 bg-muted/40 text-muted-foreground opacity-60",
      )}
    >
      <span className="text-[11px] font-medium uppercase tracking-wide">{weekday}</span>
      <span className="text-lg font-semibold leading-none tabular-nums">{dayNumber}</span>
      <span
        aria-hidden
        className={cn(
          "mt-0.5 size-1.5 rounded-full",
          selected ? "bg-primary-foreground" : available ? "bg-success" : "bg-transparent",
        )}
      />
    </button>
  );
}

/* --------------------------------- times ---------------------------------- */

function TimeSlots({
  provider,
  date,
  time,
  onSelectTime,
  onChooseAnotherDate,
}: {
  provider: Provider;
  date: string;
  time: string | undefined;
  onSelectTime: (t: string) => void;
  onChooseAnotherDate: () => void;
}) {
  const groups = groupSlots(provider, date);
  const anyOpen = hasOpenSlots(provider, date);

  if (!anyOpen) {
    const suggestion = nextOpenDay(provider);
    return (
      <div className="rounded-2xl border border-dashed border-border bg-surface/50 px-6 py-10 text-center">
        <CalendarX2 className="mx-auto mb-3 size-6 text-muted-foreground" aria-hidden />
        <p className="text-sm font-medium">No appointments available</p>
        <p className="mx-auto mt-1 max-w-xs text-xs text-muted-foreground">
          There are no available times on {formatLongDate(date)}
          {suggestion ? `. The next opening is ${formatLongDate(suggestion)}.` : "."}
        </p>
        <Button className="mt-4 min-h-11" size="sm" variant="secondary" onClick={onChooseAnotherDate}>
          Choose another date
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.period}>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {group.period}
          </h4>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {group.slots.map((slot) => {
              const selected = slot.time === time;
              return (
                <button
                  key={slot.time}
                  type="button"
                  disabled={!slot.available}
                  onClick={() => onSelectTime(slot.time)}
                  aria-pressed={selected}
                  aria-label={`${slot.label}${slot.available ? "" : ", unavailable"}`}
                  className={cn(
                    "min-h-12 rounded-xl border px-2 text-sm font-medium tabular-nums transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    selected
                      ? "border-primary bg-primary text-primary-foreground shadow-elevated"
                      : slot.available
                        ? "border-border bg-surface text-foreground hover:border-primary/50 hover:bg-accent"
                        : "cursor-not-allowed border-border/60 bg-muted/40 text-muted-foreground line-through opacity-60",
                  )}
                >
                  {slot.label}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/* --------------------------------- summary -------------------------------- */

function AppointmentSummary({
  provider,
  date,
  time,
}: {
  provider: Provider;
  date: string;
  time: string;
}) {
  return (
    <div className="rounded-2xl border border-primary/30 bg-primary/10 p-4">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-primary">
        <Check className="size-3.5 shrink-0" aria-hidden /> Your appointment
      </p>
      <p className="mt-1.5 text-sm font-semibold text-foreground">{formatLongDate(date)}</p>
      <p className="flex items-center gap-1.5 text-sm text-foreground">
        <Clock className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        {formatTimeLabel(time)}
      </p>
      <p className="mt-1 truncate text-xs text-muted-foreground">{provider.name}</p>
    </div>
  );
}

/* ---------------------------------- step ---------------------------------- */

export function BookingDateTime({
  provider,
  date,
  time,
  onSelectDate,
  onSelectTime,
  loading,
  error,
  onRetry,
}: {
  provider: Provider | undefined;
  date: string | undefined;
  time: string | undefined;
  onSelectDate: (d: string) => void;
  onSelectTime: (t: string) => void;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  /** Mobile only: the month grid is hidden behind "View calendar" so the step
   *  stays short on a phone. On md+ the calendar is always on screen. */
  const [calendarOpen, setCalendarOpen] = useState(false);

  if (error) {
    return (
      <ErrorState
        title="Unable to load availability"
        body="We couldn't retrieve the available appointment times. Your other booking details are safe."
        onRetry={onRetry}
      />
    );
  }

  if (loading || !provider) return <AvailabilitySkeleton />;

  const quickDays = bookingDays();
  const selectedDay = date ? new Date(`${date}T00:00:00`) : undefined;

  const pickDate = (next: string) => {
    onSelectDate(next);
    setCalendarOpen(false);
  };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-base font-semibold tracking-tight">
          Select your preferred date and time
        </h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Showing availability at {provider.name}.
        </p>
      </div>

      {/* Mobile: horizontal date strip + calendar toggle */}
      <div className="md:hidden">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Choose a date
          </h4>
          <Button
            size="sm"
            variant="ghost"
            className="-mr-2 h-8 px-2 text-xs"
            aria-expanded={calendarOpen}
            onClick={() => setCalendarOpen((o) => !o)}
          >
            <CalendarDays className="size-3.5" aria-hidden />
            {calendarOpen ? "Hide calendar" : "View calendar"}
          </Button>
        </div>
        {!calendarOpen ? (
          <div
            role="group"
            aria-label="Choose a date"
            className="-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-2"
          >
            {quickDays.map((d) => (
              <div key={d} className="snap-start">
                <DateCard
                  date={d}
                  selected={d === date}
                  available={isDayAvailable(provider, d)}
                  onSelect={() => pickDate(d)}
                />
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <div className="grid gap-5 md:grid-cols-[minmax(0,17.5rem)_minmax(0,1fr)] md:items-start">
        {/* Calendar — always visible on md+, toggled on mobile */}
        <div className={cn("min-w-0 md:block", calendarOpen ? "block" : "hidden")}>
          <Calendar
            mode="single"
            selected={selectedDay}
            defaultMonth={selectedDay}
            onSelect={(d) => d && pickDate(toISODate(d))}
            disabled={(d) => !isDayAvailable(provider, toISODate(d))}
            startMonth={new Date(`${todayISO()}T00:00:00`)}
            endMonth={new Date(`${lastBookableDay()}T00:00:00`)}
            className="w-full rounded-2xl border border-border bg-surface p-3"
          />
          <p className="mt-2 text-[11px] text-muted-foreground">
            Bookable up to {BOOKING_WINDOW_DAYS} days ahead. Greyed dates are fully booked.
          </p>
        </div>

        {/* Times */}
        <div className="min-w-0 space-y-4">
          {date ? (
            <>
              <div>
                <h4 className="text-sm font-semibold tracking-tight">Available times</h4>
                <p className="text-xs text-muted-foreground">{formatLongDate(date)}</p>
              </div>
              <TimeSlots
                provider={provider}
                date={date}
                time={time}
                onSelectTime={onSelectTime}
                onChooseAnotherDate={() => setCalendarOpen(true)}
              />
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-surface/50 px-6 py-10 text-center">
              <CalendarDays className="mx-auto mb-3 size-6 text-muted-foreground" aria-hidden />
              <p className="text-sm font-medium">Pick a date to see times</p>
              <p className="mx-auto mt-1 max-w-xs text-xs text-muted-foreground">
                Choose a day above and the available appointment times will appear here.
              </p>
            </div>
          )}

          {date && time && isSlotAvailable(provider, date, time) ? (
            <AppointmentSummary provider={provider} date={date} time={time} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
