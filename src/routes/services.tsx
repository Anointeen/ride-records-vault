import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BadgeCheck, CalendarClock, MapPin, Phone, Search, Star } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, Panel, StatusBadge } from "@/components/autocare/ui";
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
  providers,
  vehicleLabel,
  type Booking,
  type Provider,
} from "@/lib/autocare-data";
import { useAutoCare } from "@/lib/autocare-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/services")({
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

const categories = ["All", "Mechanic", "Auto Electrician", "AC Repair", "Tyre Service", "Detailing", "Towing"];

function Services() {
  const { vehicles, bookings, setBookingStatus, completeBooking } = useAutoCare();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<Provider | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [preset, setPreset] = useState<BookingFlowPreset | undefined>();
  const [rescheduling, setRescheduling] = useState<Booking | null>(null);
  const [bookingFilter, setBookingFilter] = useState<"upcoming" | "active" | "completed" | "cancelled">(
    "upcoming",
  );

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

  /** Advancing a booking must not hide it: follow it into its new status group. */
  const advance = (id: string, status: Booking["status"]) => {
    setBookingStatus(id, status);
    setBookingFilter(
      status === "in_progress"
        ? "active"
        : status === "cancelled"
          ? "cancelled"
          : "upcoming",
    );
  };

  const results = useMemo(
    () =>
      providers.filter(
        (p) =>
          (category === "All" || p.category === category) &&
          (p.name.toLowerCase().includes(query.toLowerCase()) ||
            p.services.some((s) => s.toLowerCase().includes(query.toLowerCase())))
      ),
    [query, category],
  );

  const startBooking = (p?: Provider) => {
    setPreset(p ? { providerId: p.id } : undefined);
    setSelected(null);
    setBookingOpen(true);
  };

  return (
    <AppShell title="Services" subtitle="Verified workshops near Lekki, Lagos">
      <div className="space-y-4">
        <VehicleSelector />

        <Tabs defaultValue="find">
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

            {results.length === 0 ? (
              <EmptyState title="No workshops match your search." body="Try another category or clear your search." />
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {results.map((p) => (
                  <Panel key={p.id}>
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
                          {p.name}
                          {p.verified ? <BadgeCheck className="size-4 shrink-0 text-primary" /> : null}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                          <MapPin className="size-3" /> {p.address} · {p.distanceKm} km
                        </p>
                        <p className="mt-1 truncate text-xs text-muted-foreground">{p.services.join(" · ")}</p>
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
                body="Book a verified workshop and your service becomes a verified record automatically."
                actionLabel="Find a workshop"
                onAction={() => startBooking()}
              />
            ) : (
              visibleBookings.map((b) => {
                const provider = providers.find((p) => p.id === b.providerId);
                const vehicle = vehicles.find((v) => v.id === b.vehicleId);
                const meta = bookingStatusMeta[b.status];
                const stageIndex = bookingFlow.indexOf(b.status);
                return (
                  <Panel key={b.id}>
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{b.service}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {provider?.name ?? "Workshop"} · {vehicle ? vehicleLabel(vehicle) : ""}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {formatDate(b.date)} at {b.time} · ref {b.ref}
                        </p>
                      </div>
                      <StatusBadge status={meta.tone} label={meta.label} />
                    </div>

                    <ol className="mt-3 grid grid-cols-4 gap-1.5">
                      {bookingFlow.map((s, i) => (
                        <li key={s} className="space-y-1">
                          <div
                            className={cn(
                              "h-1.5 rounded-full",
                              stageIndex >= i && b.status !== "cancelled" ? "bg-primary" : "bg-muted",
                            )}
                          />
                          <p className="truncate text-[10px] text-muted-foreground">
                            {bookingStatusMeta[s].label}
                          </p>
                        </li>
                      ))}
                    </ol>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {b.status === "pending" ? (
                        <Button size="sm" className="min-h-11" onClick={() => advance(b.id, "confirmed")}>
                          Mark confirmed
                        </Button>
                      ) : null}
                      {b.status === "confirmed" ? (
                        <Button size="sm" className="min-h-11" onClick={() => advance(b.id, "in_progress")}>
                          Service started
                        </Button>
                      ) : null}
                      {b.status === "in_progress" ? (
                        <Button
                          size="sm"
                          className="min-h-11"
                          onClick={() => {
                            completeBooking(b.id);
                            setBookingFilter("completed");
                            toast.success("Service completed", {
                              description: "A verified record was added to your vehicle passport.",
                            });
                          }}
                        >
                          Complete & verify
                        </Button>
                      ) : null}
                      {b.status === "pending" || b.status === "confirmed" ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="min-h-11"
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
                          onClick={() => {
                            advance(b.id, "cancelled");
                            toast("Booking cancelled");
                          }}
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
          </TabsContent>
        </Tabs>
      </div>

      {selected ? (
        <Panel className="fixed inset-x-3 bottom-24 z-40 md:hidden">
          <p className="text-sm font-semibold">{selected.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {selected.services.join(" · ")} · {selected.priceRange}
          </p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" className="min-h-11" onClick={() => startBooking(selected)}>
              Book
            </Button>
            <Button size="sm" variant="ghost" className="min-h-11" onClick={() => setSelected(null)}>
              Close
            </Button>
          </div>
        </Panel>
      ) : null}

      <BookingFlow open={bookingOpen} onOpenChange={setBookingOpen} preset={preset} />
      <RescheduleDialog booking={rescheduling} onOpenChange={(o) => !o && setRescheduling(null)} />
    </AppShell>
  );
}
