import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Panel, StatusBadge } from "@/components/autocare/ui";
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
  const { notifications } = useAutoCare();
  return (
    <AppShell title="Notifications" subtitle="Reminders, bookings and document alerts">
      <div className="space-y-3">
        {notifications.map((n) => (
          <Panel key={n.id}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{n.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{n.body}</p>
              </div>
              <span className="shrink-0 text-[11px] text-muted-foreground">
                {formatShortDate(n.date)}
              </span>
            </div>
            <div className="mt-3">
              <StatusBadge status={n.tone} />
            </div>
          </Panel>
        ))}
      </div>
    </AppShell>
  );
}
