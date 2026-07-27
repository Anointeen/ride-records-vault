import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BadgeCheck, MapPin, Phone, Search, Star } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, Panel, StatusBadge } from "@/components/autocare/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { bookingStages, bookings, providers, vehicles, type Provider } from "@/lib/autocare-data";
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
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<Provider | null>(null);

  const results = useMemo(
    () =>
      providers.filter(
        (p) =>
          (category === "All" || p.category === category) &&
          (p.name.toLowerCase().includes(query.toLowerCase()) ||
            p.services.some((s) => s.toLowerCase().includes(query.toLowerCase()))),
      ),
    [query, category],
  );

  return (
    <AppShell title="Services" subtitle="Verified workshops near Lekki, Lagos">
      <Tabs defaultValue="find">
        <TabsList className="w-full justify-start">
          <TabsTrigger value="find">Find a provider</TabsTrigger>
          <TabsTrigger value="bookings">My bookings</TabsTrigger>
        </TabsList>

        <TabsContent value="find" className="mt-4 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search workshops or services"
              className="h-12 pl-9"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-2 text-xs font-medium",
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
            <EmptyState
              title="No providers match your search"
              body="Try a different service type or clear the filters to see all workshops nearby."
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {results.map((p) => (
                <Panel key={p.id}>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <div className="min-w-0">
                      <div className="flex min-w-0 items-center gap-2">
                        <h3 className="truncate text-sm font-semibold">{p.name}</h3>
                        {p.verified ? <BadgeCheck className="size-4 shrink-0 text-primary" /> : null}
                      </div>
                      <p className="truncate text-xs text-muted-foreground">{p.category}</p>
                    </div>
                    <span className="flex shrink-0 items-center gap-1 text-xs">
                      <Star className="size-3.5 fill-warning text-warning" />
                      {p.rating}
                      <span className="text-muted-foreground">({p.reviews})</span>
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.services.slice(0, 3).map((s) => (
                      <span key={s} className="rounded-full bg-secondary px-2.5 py-1 text-[11px]">
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <p className="truncate text-xs text-muted-foreground">
                      {p.distanceKm} km away · {p.priceRange}
                    </p>
                    <Button size="sm" variant="secondary" onClick={() => setSelected(p)}>
                      View profile
                    </Button>
                  </div>
                </Panel>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="bookings" className="mt-4 space-y-4">
          <Tabs defaultValue="upcoming">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="completed">Completed</TabsTrigger>
              <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
            </TabsList>
            {(["upcoming", "completed", "cancelled"] as const).map((tab) => {
              const items = bookings.filter((b) => b.tab === tab);
              return (
                <TabsContent key={tab} value={tab} className="mt-4 space-y-3">
                  {items.length === 0 ? (
                    <EmptyState title={`No ${tab} bookings`} body="Bookings you make will appear here." />
                  ) : (
                    items.map((b) => (
                      <Panel key={b.id}>
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{b.service}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {b.provider} · {b.vehicle}
                            </p>
                          </div>
                          <StatusBadge
                            status={tab === "cancelled" ? "overdue" : tab === "completed" ? "good" : "attention"}
                            label={tab === "cancelled" ? "Cancelled" : bookingStages[b.stage]}
                          />
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                          {b.date} · {b.time} · {b.price}
                        </p>
                        {tab === "upcoming" ? (
                          <ol className="mt-4 grid grid-cols-6 gap-1">
                            {bookingStages.map((s, i) => (
                              <li key={s} className="space-y-1.5">
                                <div
                                  className={cn(
                                    "h-1.5 rounded-full",
                                    i <= b.stage ? "bg-primary" : "bg-muted",
                                  )}
                                />
                                <p className="text-[9px] leading-tight text-muted-foreground">{s}</p>
                              </li>
                            ))}
                          </ol>
                        ) : null}
                      </Panel>
                    ))
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        </TabsContent>
      </Tabs>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selected?.name}
              {selected?.verified ? <BadgeCheck className="size-4 text-primary" /> : null}
            </DialogTitle>
            <DialogDescription>
              {selected?.category} · {selected?.rating} ★ ({selected?.reviews} reviews)
            </DialogDescription>
          </DialogHeader>
          {selected ? (
            <div className="space-y-4">
              <div className="gradient-hero grid h-28 place-items-center rounded-2xl border border-border text-xs text-muted-foreground">
                Workshop photos
              </div>
              <div className="space-y-1.5 text-sm">
                <p className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="size-4" /> {selected.address}
                </p>
                <p className="text-muted-foreground">{selected.hours}</p>
                <p className="text-muted-foreground">Price range: {selected.priceRange}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selected.services.map((s) => (
                  <span key={s} className="rounded-full bg-secondary px-2.5 py-1 text-[11px]">
                    {s}
                  </span>
                ))}
              </div>
              <Panel title="Book this service">
                <p className="text-xs text-muted-foreground">
                  Vehicle: {vehicles[0].year} {vehicles[0].make} {vehicles[0].model} · Earliest slot: tomorrow
                  09:00
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    onClick={() => {
                      toast.success("Booking confirmed", { description: `${selected.name} · tomorrow 09:00` });
                      setSelected(null);
                    }}
                  >
                    Confirm booking
                  </Button>
                  <Button variant="secondary" onClick={() => toast("Calling workshop…")}>
                    <Phone /> Call
                  </Button>
                  <Button variant="ghost" onClick={() => toast("Opening directions…")}>
                    Directions
                  </Button>
                </div>
              </Panel>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
