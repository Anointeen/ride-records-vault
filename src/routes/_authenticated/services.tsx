import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  BadgeCheck,
  CalendarClock,
  CalendarX2,
  CloudOff,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Star,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, Panel, PanelSkeleton, StatusBadge } from "@/components/autocare/ui";
import { VehicleSelector } from "@/components/autocare/VehicleSelector";
import { BookingFlow, type BookingFlowPreset } from "@/components/autocare/BookingFlow";
import { RescheduleDialog } from "@/components/autocare/RescheduleDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  bookingFlow,
  bookingStatusMeta,
  formatDate,
  vehicleLabel,
  type Booking,
  type Provider,
} from "@/lib/autocare-data";
import { SLOT_TAKEN, useAutoCare } from "@/lib/autocare-store";
import { formatTimeLabel } from "@/lib/booking-availability";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/services")({
  // Lets other pages (the notification feed) open straight on My bookings.
  // Anything else falls back to the default tab rather than erroring.
  validateSearch: (search: Record<string, unknown>): { tab?: "bookings" } =>
    search["tab"] === "bookings" ? { tab: "bookings" } : {},
  head: () => ({
    meta: [
      { title: "Services — Find Mechanics & Book Repairs | AutoCare" },
      {
        name: "description",
        content:
          "Discover verified mechanics, auto electricians, tyre shops and detailers near you, then book a service in a few taps.",
      },
      { property: "og:title", content: "Services — Find Mechanics & Book Repairs | AutoCare" },
      {
        property: "og:description",
        content: "Verified workshops, transparent price ranges and simple service booking.",
      },
    ],
  }),
  component: Services,
});

const categories = [
  "All",
  "Mechanic",
  "Auto Electrician",
  "AC Repair",
  "Tyre Service",
  "Detailing",
  "Towing",
];

function Services() {
  const { tab } = Route.useSearch();
  const {
    providers,
    providersLoading,
    providersError,
    retryProviders,
    hydrated,
    loadError,
    retryLoad,
    vehicles,
    bookings,
    setBookingStatus,
    completeBooking,
  } = useAutoCare();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [bookingOpen, setBookingOpen] = useState(false);
  const [preset, setPreset] = useState<BookingFlowPreset | undefined>();
  const [rescheduling, setRescheduling] = useState<Booking | null>(null);
  const [bookingFilter, setBookingFilter] = useState<
    "upcoming" | "active" | "completed" | "cancelled"
  >("upcoming");

  const bookingGroups = useMemo(
    () => ({
      upcoming: bookings.filter((b) => b.status === "pending" || b.status === "confirmed"),
      active: bookings.filter((b) => b.status === "in_progress"),
      completed: bookings.filter((b) => b.status === "completed"),
      cancelled: bookings.filter((b) => b.status === "cancelled"),
    }),
    [bookings],
  );
  const visibleBookings = bookingGroups[bookingFilter];

  /** The booking whose status is currently being written, if any. */
  const [pendingId, setPendingId] = useState<string | null>(null);

  /** Friendly copy for a failed status write — never raw database text. */
  const statusErrorMessage = (err: unknown) =>
    err instanceof Error && err.message === SLOT_TAKEN
      ? "That time slot is no longer available."
      : "We couldn't update this booking. Check your connection and try again.";

  /**
   * Advancing a booking must not hide it: follow it into its new status group —
   * but only once the database has accepted the change. On failure the booking
   * keeps its previous status and stays in its current group.
   */
  const advance = async (id: string, status: Booking["status"], onDone?: () => void) => {
    if (pendingId) return;
    setPendingId(id);
    try {
      await setBookingStatus(id, status);
    } catch (err) {
      toast.error(statusErrorMessage(err));
      return;
    } finally {
      setPendingId(null);
    }
    setBookingFilter(
      status === "in_progress" ? "active" : status === "cancelled" ? "cancelled" : "upcoming",
    );
    onDone?.();
  };

  const results = useMemo(
    () =>
      providers.filter(
        (p) =>
          (category === "All" || p.category === category) &&
          (p.name.toLowerCase().includes(query.toLowerCase()) ||
            p.services.some((s) => s.toLowerCase().includes(query.toLowerCase()))),
      ),
    [providers, query, category],
  );

  const startBooking = (p?: Provider) => {
    setPreset(p ? { providerId: p.id } : undefined);
    setBookingOpen(true);
  };

  return (
    <AppShell title="Services" subtitle="Verified workshops near Lekki, Lagos">
      <div className="space-y-4">
        <VehicleSelector />

        {/* Uncontrolled as before — the search param only chooses which tab
            opens first, so switching tabs by hand still works normally. */}
        <Tabs defaultValue={tab === "bookings" ? "bookings" : "find"}>
          <TabsList className="w-full justify-start">
            <TabsTrigger value="find">Find services</TabsTrigger>
            <TabsTrigger value="bookings">My bookings</TabsTrigger>
          </TabsList>

          <TabsContent value="find" className="mt-4 space-y-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search workshops or services"
                className="h-11 pl-9"
              />
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={cn(
                    "min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium",
                    c === category
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-surface text-muted-foreground",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>

            {/*
              The store falls back to a saved copy of the directory when the live
              query fails, so the list still works and bookings still resolve to
              real providers. Say so plainly rather than passing it off as live.
            */}
            {providersError ? (
              <div className="rounded-2xl border border-warning/30 bg-warning/10 p-4">
                <p className="flex items-start gap-2 text-sm font-medium text-warning">
                  <CloudOff className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>Showing saved workshop details</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  We couldn't reach the live workshop directory, so ratings, opening hours and
                  availability may be out of date.
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-3 min-h-11"
                  onClick={retryProviders}
                >
                  <RefreshCw /> Try again
                </Button>
              </div>
            ) : null}

            {providersLoading ? (
              <div className="grid gap-3 md:grid-cols-2" aria-busy="true">
                <span className="sr-only">Loading workshops…</span>
                <PanelSkeleton rows={2} />
                <PanelSkeleton rows={2} />
              </div>
            ) : results.length === 0 ? (
              <EmptyState
                title="No workshops match your search."
                body="Try another category or clear your search."
              />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {results.map((p) => (
                  <Panel key={p.id}>
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
                          {p.name}
                          {p.verified ? (
                            <BadgeCheck className="size-4 shrink-0 text-primary" />
                          ) : null}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                          <MapPin className="size-3" /> {p.address} · {p.distanceKm} km
                        </p>
                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {p.services.join(" · ")}
                        </p>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 text-sm">
                        <Star className="size-4 fill-warning text-warning" />
                        {p.rating}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1">
                        <Star className="size-3 fill-warning text-warning" />
                        {p.rating} · {p.reviews} reviews
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-muted-foreground">
                        {p.completedJobs.toLocaleString("en-US")} jobs completed
                      </span>
                      {p.verified ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 font-medium text-primary">
                          <BadgeCheck className="size-3" /> Verified Provider
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-muted-foreground">
                          Unverified
                        </span>
                      )}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button size="sm" className="min-h-11" onClick={() => startBooking(p)}>
                        Book service
                      </Button>
                      <Button size="sm" variant="secondary" className="min-h-11" asChild>
                        <Link
                          to="/workshops/$providerId"
                          params={{ providerId: p.id }}
                          aria-label={`View details for ${p.name}`}
                        >
                          View details
                        </Link>
                      </Button>
                    </div>
                  </Panel>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="bookings" className="mt-4 space-y-3">
            {/* Hydration first: without this the empty state flashes before the
                garage arrives, telling the user their bookings are gone. */}
            {!hydrated ? (
              <div className="space-y-3" aria-busy="true">
                <span className="sr-only">Loading your bookings…</span>
                <PanelSkeleton rows={2} />
                <PanelSkeleton rows={2} />
              </div>
            ) : loadError ? (
              <EmptyState
                icon={<CalendarX2 className="mx-auto size-6" />}
                title="We couldn't load your bookings."
                body="Check your connection and try again. Your saved bookings are safe."
                actionLabel="Try again"
                onAction={retryLoad}
              />
            ) : (
              <>
                <div
                  role="tablist"
                  aria-label="Booking status"
                  className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
                >
                  {(["upcoming", "active", "completed", "cancelled"] as const).map((key) => (
                    <button
                      key={key}
                      role="tab"
                      aria-selected={bookingFilter === key}
                      onClick={() => setBookingFilter(key)}
                      className={cn(
                        "min-h-11 shrink-0 rounded-full border px-4 py-2 text-sm font-medium capitalize transition-colors",
                        bookingFilter === key
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border bg-surface text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {key} ({bookingGroups[key].length})
                    </button>
                  ))}
                </div>

                {visibleBookings.length === 0 ? (
                  <EmptyState
                    title={
                      bookings.length === 0 ? "No bookings yet." : `No ${bookingFilter} bookings.`
                    }
                    body="Book a workshop and the service is added to your vehicle's history when you mark it completed."
                    actionLabel="Find a workshop"
                    onAction={() => startBooking()}
                  />
                ) : (
                  visibleBookings.map((b) => {
                    const provider = providers.find((p) => p.id === b.providerId);
                    const vehicle = vehicles.find((v) => v.id === b.vehicleId);
                    const meta = bookingStatusMeta[b.status];
                    const stageIndex = bookingFlow.indexOf(b.status);
                    const busy = pendingId === b.id;
                    return (
                      <Panel key={b.id} className="p-3 sm:p-5">
                        {/*
                          Mobile stacks: status, then service, then one metadata
                          line per fact so nothing has to share a row at 320px.
                          From sm the badge moves to the top right and the
                          metadata rejoins into the original two lines.
                        */}
                        <div className="flex flex-col gap-1.5 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-3">
                          <div className="sm:col-start-2 sm:row-start-1">
                            <StatusBadge status={meta.tone} label={meta.label} />
                          </div>
                          <div className="min-w-0 sm:col-start-1 sm:row-start-1">
                            <h3 className="break-words text-sm font-semibold leading-snug">
                              {b.service}
                            </h3>
                            <p className="break-words text-xs text-muted-foreground">
                              <span>{provider?.name ?? "Workshop"}</span>
                              {vehicle ? (
                                <>
                                  <span className="hidden sm:inline"> · </span>
                                  <span className="block sm:inline">{vehicleLabel(vehicle)}</span>
                                </>
                              ) : null}
                            </p>
                            <p className="break-words text-xs text-muted-foreground">
                              {/* Displays 12-hour; the machine-readable value
                                  stays the stored 24-hour slot. */}
                              <time dateTime={`${b.date}T${b.time}`}>
                                {formatDate(b.date)} at {formatTimeLabel(b.time)}
                              </time>
                              <span className="hidden sm:inline"> · </span>
                              <span className="block sm:inline">ref {b.ref}</span>
                            </p>
                          </div>
                        </div>

                        {/*
                          The four stages stack on mobile so each label gets a
                          full-width row, and return to the compact horizontal
                          strip from sm where the columns are wide enough.
                        */}
                        <ol className="mt-3 space-y-1.5 sm:grid sm:grid-cols-4 sm:gap-1.5 sm:space-y-0">
                          {bookingFlow.map((s, i) => {
                            const reached = stageIndex >= i && b.status !== "cancelled";
                            const current = stageIndex === i && b.status !== "cancelled";
                            return (
                              <li
                                key={s}
                                aria-current={current ? "step" : undefined}
                                className="flex items-center gap-2 sm:block sm:space-y-1"
                              >
                                <span
                                  aria-hidden
                                  className={cn(
                                    "h-1.5 w-6 shrink-0 rounded-full sm:w-full",
                                    reached ? "bg-primary" : "bg-muted",
                                  )}
                                />
                                <span
                                  className={cn(
                                    "break-words text-xs sm:block sm:text-[10px]",
                                    current
                                      ? "font-medium text-foreground"
                                      : "text-muted-foreground",
                                  )}
                                >
                                  {bookingStatusMeta[s].label}
                                </span>
                              </li>
                            );
                          })}
                        </ol>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {b.status === "pending" ? (
                            <Button
                              size="sm"
                              className="min-h-11"
                              disabled={busy}
                              onClick={() => void advance(b.id, "confirmed")}
                            >
                              Mark confirmed
                            </Button>
                          ) : null}
                          {b.status === "confirmed" ? (
                            <Button
                              size="sm"
                              className="min-h-11"
                              disabled={busy}
                              onClick={() => void advance(b.id, "in_progress")}
                            >
                              Service started
                            </Button>
                          ) : null}
                          {b.status === "in_progress" ? (
                            <Button
                              size="sm"
                              className="min-h-11"
                              disabled={busy}
                              onClick={async () => {
                                if (pendingId) return;
                                setPendingId(b.id);
                                try {
                                  await completeBooking(b.id);
                                } catch (err) {
                                  // The booking stays in progress and keeps its slot.
                                  toast.error(statusErrorMessage(err));
                                  return;
                                } finally {
                                  setPendingId(null);
                                }
                                setBookingFilter("completed");
                                toast.success("Service completed", {
                                  description:
                                    "Added to this vehicle's history as a self-reported record.",
                                });
                              }}
                            >
                              Mark completed
                            </Button>
                          ) : null}
                          {b.status === "pending" || b.status === "confirmed" ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              className="min-h-11"
                              disabled={busy}
                              onClick={() => setRescheduling(b)}
                            >
                              <CalendarClock /> Reschedule
                            </Button>
                          ) : null}
                          {b.status !== "completed" && b.status !== "cancelled" ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="min-h-11"
                              disabled={busy}
                              // Confirmed only after the database accepts it, so a
                              // failed cancellation never reads as cancelled.
                              onClick={() =>
                                void advance(b.id, "cancelled", () => toast("Booking cancelled"))
                              }
                            >
                              Cancel
                            </Button>
                          ) : null}
                          {provider ? (
                            <Button size="sm" variant="secondary" className="min-h-11" asChild>
                              <a href={`tel:${provider.phone}`}>
                                <Phone /> Call
                              </a>
                            </Button>
                          ) : null}
                        </div>
                      </Panel>
                    );
                  })
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <BookingFlow open={bookingOpen} onOpenChange={setBookingOpen} preset={preset} />
      <RescheduleDialog booking={rescheduling} onOpenChange={(o) => !o && setRescheduling(null)} />
    </AppShell>
  );
}
