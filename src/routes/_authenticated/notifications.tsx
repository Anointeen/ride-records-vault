import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BellOff, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, Panel, PanelSkeleton, StatusBadge } from "@/components/autocare/ui";
import { useAutoCare } from "@/lib/autocare-store";
import { formatShortDate, type AppNotification } from "@/lib/autocare-data";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({
    meta: [
      { title: "Notifications — Reminders & Booking Updates | AutoCare" },
      {
        name: "description",
        content:
          "Maintenance reminders, booking status updates, document expiry and insurance renewal alerts in one place.",
      },
      { property: "og:title", content: "Notifications — Reminders & Booking Updates | AutoCare" },
      {
        property: "og:description",
        content: "Every AutoCare reminder and booking update in one feed.",
      },
    ],
  }),
  component: Notifications,
});

/**
 * Where a notification leads, derived only from what the feed actually stores.
 * Notifications carry no type column, so the title is the only classifier
 * available — and only the notices this app creates are mapped. Anything else
 * (including reminders seeded elsewhere) returns null and stays a plain card,
 * rather than guessing a destination that may be wrong.
 */
type Destination = { to: "/services"; search: { tab: "bookings" } } | { to: "/records" };

function destinationFor(n: AppNotification): Destination | null {
  // "Booking requested" / "Booking cancelled" / "Booking rescheduled"
  if (n.title.startsWith("Booking ")) return { to: "/services", search: { tab: "bookings" } };
  if (n.title === "Service record added") return { to: "/records" };
  return null;
}

/**
 * Wraps a card in a real anchor when there is somewhere to go. Enter is handled
 * by the browser; Space is added because anchors scroll instead of activating.
 * A notification about another vehicle also selects that vehicle, so the
 * destination shows the car the notice is about.
 */
function NotificationLink({
  destination,
  onNavigate,
  children,
}: {
  destination: Destination;
  onNavigate: () => void;
  children: ReactNode;
}) {
  return (
    <Link
      {...destination}
      onClick={onNavigate}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Spacebar") return;
        e.preventDefault();
        e.currentTarget.click();
      }}
      className="block rounded-2xl transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-px [&>section]:transition-colors [&>section]:hover:border-primary/40"
    >
      {children}
    </Link>
  );
}

function Notifications() {
  const { hydrated, notifications, selectVehicle } = useAutoCare();

  return (
    <AppShell title="Notifications" subtitle="Reminders, bookings and document alerts">
      {!hydrated ? (
        <div className="space-y-3">
          <PanelSkeleton rows={2} />
          <PanelSkeleton rows={2} />
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<BellOff className="mx-auto size-6" />}
          title="No notifications yet."
          body="Maintenance reminders, booking updates and document expiry alerts will appear here."
        />
      ) : (
        <ul className="space-y-3">
          {notifications.map((n) => {
            const destination = destinationFor(n);
            const card = (
              /* Tighter gutters at 320–639px; the shared Panel padding returns at sm. */
              <Panel className="p-3 sm:p-5">
                {/*
                  Mobile stacks: title, body, then the date on its own row, so a
                  long title has the full card width to wrap into. From sm the
                  date is placed explicitly into the second column of the first
                  row, restoring the desktop layout without reordering the DOM.
                */}
                <article className="flex flex-col gap-1.5 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-4">
                  <div className="min-w-0 space-y-1 sm:col-start-1 sm:row-start-1">
                    <h2 className="break-words text-sm font-semibold leading-snug">{n.title}</h2>
                    <p className="break-words text-xs leading-relaxed text-muted-foreground">
                      {n.body}
                    </p>
                  </div>
                  <time
                    dateTime={n.date}
                    className="text-[11px] font-medium text-muted-foreground sm:col-start-2 sm:row-start-1 sm:whitespace-nowrap sm:text-right"
                  >
                    {formatShortDate(n.date)}
                  </time>
                </article>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusBadge status={n.tone} />
                  {destination ? (
                    <span
                      aria-hidden
                      className="ml-auto inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground"
                    >
                      View
                      <ChevronRight className="size-3.5" />
                    </span>
                  ) : null}
                </div>
              </Panel>
            );

            return (
              <li key={n.id}>
                {destination ? (
                  <NotificationLink
                    destination={destination}
                    onNavigate={() => {
                      if (n.vehicleId) selectVehicle(n.vehicleId);
                    }}
                  >
                    {card}
                  </NotificationLink>
                ) : (
                  card
                )}
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}
