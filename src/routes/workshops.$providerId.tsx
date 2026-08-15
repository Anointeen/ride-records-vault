import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  CalendarClock,
  Clock,
  MapPin,
  Navigation,
  Phone,
  Star,
  Wrench,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ErrorState, Panel, PanelSkeleton } from "@/components/autocare/ui";
import { BookingFlow } from "@/components/autocare/BookingFlow";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/autocare-data";
import { formatTimeLabel } from "@/lib/booking-availability";
import {
  availableDays,
  mapsDirectionsUrl,
  openStatus,
  ratingBreakdown,
  workshopReviews,
} from "@/lib/workshop-details";
import { useAutoCare } from "@/lib/autocare-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/workshops/$providerId")({
  head: () => {
    const title = "Workshop Profile — Ratings, Services & Booking | AutoCare";
    const description =
      "View workshop ratings, reviews, services, opening hours, location and availability, then book a service in a few taps.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: WorkshopDetails,
});

function WorkshopDetails() {
  const { providerId } = Route.useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const { providers, hydrated } = useAutoCare();
  const provider = useMemo(
    () => providers.find((p) => p.id === providerId),
    [providers, providerId],
  );

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), provider || hydrated ? 220 : 900);
    return () => clearTimeout(t);
  }, [providerId, attempt, provider, hydrated]);

  const status = useMemo(() => (provider ? openStatus(provider) : null), [provider]);
  const reviews = useMemo(() => (provider ? workshopReviews(provider) : []), [provider]);
  const breakdown = useMemo(() => (provider ? ratingBreakdown(provider) : []), [provider]);
  const days = useMemo(() => (provider ? availableDays(provider) : []), [provider]);

  if (!provider) {
    return (
      <AppShell
        title="Workshop"
        subtitle="Service provider profile"
        backTo="/services"
        backLabel="Back to services"
      >
        <ErrorState
          title="We couldn't load this workshop's details."
          body="This workshop may no longer be listed. Try again, or head back to browse other verified workshops near you."
          onRetry={() => navigate({ to: "/services" })}
        />
      </AppShell>
    );
  }

  if (loading) {
    return (
      <AppShell
        title={provider.name}
        subtitle={provider.category}
        backTo="/services"
        backLabel="Back to services"
      >
        <div className="space-y-4">
          <PanelSkeleton rows={3} />
          <PanelSkeleton rows={2} />
          <PanelSkeleton rows={4} />
        </div>
      </AppShell>
    );
  }

  const bookable = !!status?.open;

  const primaryActions = (
    <div className="grid gap-2 sm:grid-cols-3">
      <Button
        className="min-h-11 w-full"
        onClick={() => setBookingOpen(true)}
        aria-label={`Book a service at ${provider.name}`}
      >
        <Wrench /> Book a service
      </Button>
      {provider.phone ? (
        <Button variant="secondary" className="min-h-11 w-full" asChild>
          <a href={`tel:${provider.phone.replace(/\s/g, "")}`} aria-label={`Call ${provider.name}`}>
            <Phone /> Call workshop
          </a>
        </Button>
      ) : (
        <Button
          variant="secondary"
          className="min-h-11 w-full"
          disabled
          aria-label="Sign in to see the workshop phone number"
        >
          <Phone /> Sign in to call
        </Button>
      )}

      <Button variant="secondary" className="min-h-11 w-full" asChild>
        <a
          href={mapsDirectionsUrl(provider)}
          target="_blank"
          rel="noreferrer"
          aria-label={`Get directions to ${provider.name}`}
        >
          <Navigation /> Get directions
        </a>
      </Button>
    </div>
  );

  return (
    <AppShell
      title={provider.name}
      subtitle={`${provider.category} · ${provider.distanceKm} km away`}
      backTo="/services"
      backLabel="Back to services"
    >
      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6 lg:space-y-0">
        <div className="min-w-0 space-y-4">
          {/* Header */}
          <Panel className="overflow-hidden">
            <div
              role="img"
              aria-label={`${provider.name} workshop photo placeholder`}
              className="mb-4 flex h-32 w-full items-center justify-center rounded-xl bg-gradient-to-br from-primary/25 via-primary/10 to-surface sm:h-40"
            >
              <span className="text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
                {provider.name
                  .split(" ")
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join("")}
              </span>
            </div>

            <div className="min-w-0 space-y-2">
              <h2 className="text-lg font-semibold tracking-tight break-words sm:text-xl">
                {provider.name}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {provider.verified ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 font-medium text-primary">
                    <BadgeCheck className="size-3 shrink-0" aria-hidden /> AutoCare Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-muted-foreground">
                    Not yet verified
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1">
                  <Star className="size-3 shrink-0 fill-warning text-warning" aria-hidden />
                  <span>
                    {provider.rating} rating · {provider.reviews} reviews
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-muted-foreground">
                  {provider.completedJobs.toLocaleString("en-US")} jobs completed
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-medium",
                    status?.open
                      ? "border-success/40 bg-success/10 text-success"
                      : "border-border bg-surface text-muted-foreground",
                  )}
                >
                  <Clock className="size-3 shrink-0" aria-hidden /> {status?.label}
                </span>
              </div>
              <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span className="break-words">
                  {provider.address} · {provider.distanceKm} km from you
                </span>
              </p>
            </div>

            <div className="mt-4">{primaryActions}</div>
          </Panel>

          <Panel title="About">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {provider.name} is a {provider.category.toLowerCase()} workshop on AutoCare serving
              drivers around {provider.address.split(",").slice(-1)[0].trim()}. The team handles{" "}
              {provider.services.length} service categories, has completed{" "}
              {provider.completedJobs.toLocaleString("en-US")} jobs through the platform and
              typically charges {provider.priceRange}.{" "}
              {provider.verified
                ? "This workshop has completed AutoCare's verification checks."
                : "This workshop is still completing AutoCare's verification checks."}
            </p>
          </Panel>

          <Panel title="Services offered">
            <ul className="flex flex-wrap gap-2">
              {provider.services.map((s) => (
                <li
                  key={s}
                  className="max-w-full break-words rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-foreground"
                >
                  {s}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">
              Typical price range: {provider.priceRange}
            </p>
          </Panel>

          <Panel title="Ratings & reviews">
            <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
              <div className="text-center sm:text-left">
                <p className="text-3xl font-semibold tracking-tight">{provider.rating}</p>
                <p className="text-xs text-muted-foreground">
                  out of 5 · {provider.reviews} reviews
                </p>
              </div>
              <ul className="space-y-1.5">
                {breakdown.map((b) => (
                  <li
                    key={b.stars}
                    className="grid grid-cols-[3.5rem_minmax(0,1fr)_3rem] items-center gap-2"
                  >
                    <span className="text-xs text-muted-foreground">{b.stars} stars</span>
                    <span className="h-2 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${Math.round((b.count / provider.reviews) * 100)}%` }}
                      />
                    </span>
                    <span className="text-right text-xs text-muted-foreground">{b.count}</span>
                  </li>
                ))}
              </ul>
            </div>

            <ul className="mt-4 space-y-3">
              {reviews.map((r) => (
                <li key={r.id} className="rounded-2xl border border-border bg-surface p-3">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <p className="truncate text-sm font-medium">{r.author}</p>
                    <p className="shrink-0 text-xs text-muted-foreground">{formatDate(r.date)}</p>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{r.rating} out of 5 stars</p>
                  <p className="mt-2 break-words text-sm leading-relaxed text-muted-foreground">
                    {r.body}
                  </p>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Location">
            <div
              role="img"
              aria-label={`Map placeholder showing ${provider.name} at ${provider.address}`}
              className="flex h-36 w-full items-center justify-center rounded-xl border border-border bg-[repeating-linear-gradient(45deg,var(--color-muted)_0,var(--color-muted)_10px,transparent_10px,transparent_20px)] sm:h-44"
            >
              <MapPin className="size-6 text-primary" aria-hidden />
            </div>
            <p className="mt-3 break-words text-sm">{provider.address}</p>
            <p className="text-xs text-muted-foreground">
              {provider.distanceKm} km from your location
            </p>
            <Button variant="secondary" className="mt-3 min-h-11 w-full sm:w-auto" asChild>
              <a href={mapsDirectionsUrl(provider)} target="_blank" rel="noreferrer">
                <Navigation /> Get directions
              </a>
            </Button>
          </Panel>

          <Panel title="Availability">
            <p className="flex items-center gap-1.5 text-sm">
              <Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="break-words">{provider.hours}</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{status?.detail}</p>

            <h3 className="mt-4 text-xs font-medium text-muted-foreground">
              Next available booking days
            </h3>
            <div className="-mx-1 mt-2 min-w-0 overflow-x-auto px-1 pb-1">
              <ul className="flex w-max gap-2">
                {days.map((d) => (
                  <li key={d.date} className="shrink-0">
                    <span
                      aria-label={`${formatDate(d.date)} ${d.available ? "available" : "unavailable"}`}
                      className={cn(
                        "block w-20 rounded-xl border px-2 py-2 text-center text-xs",
                        d.available
                          ? "border-border bg-surface"
                          : "border-border bg-surface text-muted-foreground line-through opacity-60",
                      )}
                    >
                      {formatDate(d.date).split(",")[0]}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <h3 className="mt-4 text-xs font-medium text-muted-foreground">Appointment slots</h3>
            <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {provider.slots.map((t) => (
                <li
                  key={t}
                  className="min-h-11 rounded-xl border border-border bg-surface px-2 py-2.5 text-center text-sm"
                >
                  {formatTimeLabel(t)}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">
              Pick your exact day and time in the booking flow.
            </p>
          </Panel>
        </div>

        {/* Booking card — sidebar on desktop, normal flow on mobile */}
        <Panel className="lg:sticky lg:top-24">
          <h2 className="break-words text-sm font-semibold tracking-tight">{provider.name}</h2>
          <dl className="mt-3 divide-y divide-border text-sm">
            {[
              ["Rating", `${provider.rating} (${provider.reviews} reviews)`],
              ["Distance", `${provider.distanceKm} km`],
              ["Status", status?.label ?? "—"],
              ["Category", provider.category],
              ["Price range", provider.priceRange],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-2">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="break-words text-right">{v}</dd>
              </div>
            ))}
          </dl>
          <Button
            className="mt-4 min-h-11 w-full"
            disabled={!bookable}
            onClick={() => setBookingOpen(true)}
            aria-label={`Book a service at ${provider.name}`}
          >
            <CalendarClock /> Book a service
          </Button>
          {!bookable ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Booking is paused while this workshop is closed. Opening hours: {provider.hours}.
            </p>
          ) : null}
          <Button variant="ghost" className="mt-2 min-h-11 w-full" asChild>
            <Link to="/services">Back to all workshops</Link>
          </Button>
        </Panel>
      </div>

      <BookingFlow
        open={bookingOpen}
        onOpenChange={setBookingOpen}
        preset={{ providerId: provider.id }}
      />
    </AppShell>
  );
}
