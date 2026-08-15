import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { BellOff, ChevronRight, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { EmptyState, Panel, PanelSkeleton, StatusBadge } from "@/components/autocare/ui";
import { cn } from "@/lib/utils";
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
 * A real anchor on the title whose ::after overlay stretches across the card, so
 * the whole card is clickable without nesting the delete button inside a link —
 * which would be invalid markup and would swallow the button's own activation.
 *
 * Enter is handled by the browser; Space is added because anchors scroll rather
 * than activate. A notification about another vehicle also selects that vehicle,
 * so the destination shows the car the notice is about.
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
      // The focus ring is drawn on the card by the Panel's has-[a:focus-visible]
      // rules, so the anchor itself stays visually quiet.
      className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none"
    >
      {children}
    </Link>
  );
}

function Notifications() {
  const { hydrated, notifications, selectVehicle, deleteNotification, restoreNotification } =
    useAutoCare();

  /**
   * Immediate delete with an undo, rather than a confirmation dialog: the
   * notification is only a copy of an event, and the booking, service record,
   * activity entry and vehicle it refers to are untouched either way.
   */
  const remove = (n: AppNotification) => {
    deleteNotification(n.id);
    toast("Notification deleted", {
      action: { label: "Undo", onClick: () => restoreNotification(n) },
    });
  };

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
            const title = <>{n.title}</>;

            return (
              <li key={n.id}>
                {/* Tighter gutters at 320–639px; the shared Panel padding returns at sm.
                    `relative` anchors the stretched link; the ring is drawn on the
                    card so keyboard focus still outlines the whole notification. */}
                <Panel
                  className={cn(
                    "relative p-3 sm:p-5",
                    destination &&
                      "transition-colors hover:border-primary/40 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring has-[a:focus-visible]:ring-offset-2 has-[a:focus-visible]:ring-offset-background",
                  )}
                >
                  {/*
                    Mobile stacks: title, body, then the date on its own row, so a
                    long title has the full card width to wrap into. From sm the
                    date is placed explicitly into the second column of the first
                    row, restoring the desktop layout without reordering the DOM.
                  */}
                  <article className="flex flex-col gap-1.5 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-4">
                    <div className="min-w-0 space-y-1 sm:col-start-1 sm:row-start-1">
                      <h2 className="break-words text-sm font-semibold leading-snug">
                        {destination ? (
                          <NotificationLink
                            destination={destination}
                            onNavigate={() => {
                              if (n.vehicleId) selectVehicle(n.vehicleId);
                            }}
                          >
                            {title}
                          </NotificationLink>
                        ) : (
                          title
                        )}
                      </h2>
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
                        className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground"
                      >
                        View
                        <ChevronRight className="size-3.5" />
                      </span>
                    ) : null}
                    {/* Sits above the stretched link rather than inside it, so the
                        card stays one link and this stays a real button. */}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete notification: ${n.title}`}
                      onClick={() => remove(n)}
                      className="relative z-10 ml-auto size-9 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </Panel>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}
