import { createFileRoute } from "@tanstack/react-router";
import { BellOff } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState, Panel, PanelSkeleton, StatusBadge } from "@/components/autocare/ui";
import { useAutoCare } from "@/lib/autocare-store";
import { formatShortDate } from "@/lib/autocare-data";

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

function Notifications() {
  const { hydrated, notifications } = useAutoCare();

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
          {notifications.map((n) => (
            <li key={n.id}>
              {/* Tighter gutters at 320–639px; the shared Panel padding returns at sm. */}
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
                <div className="mt-3 flex flex-wrap">
                  <StatusBadge status={n.tone} />
                </div>
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
