import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarPlus, Droplets, Fuel, Plus, Wrench } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Meter, Panel, StatTile, StatusBadge } from "@/components/autocare/ui";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { km, maintenance, recentActivity, statusLabel, user, vehicles } from "@/lib/autocare-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "AutoCare — Vehicle Health & Maintenance Dashboard" },
      {
        name: "description",
        content:
          "Track your car's health score, maintenance schedule, fuel, expenses and service bookings in one dashboard.",
      },
      { property: "og:title", content: "AutoCare — Vehicle Health & Maintenance Dashboard" },
      {
        property: "og:description",
        content: "Track your car's health score, maintenance schedule, fuel, expenses and service bookings in one dashboard.",
      },
    ],
  }),
  component: Dashboard,
});

const quickActions = [
  { label: "Book Service", icon: CalendarPlus },
  { label: "Log Fuel", icon: Fuel },
  { label: "Add Service", icon: Wrench },
  { label: "Add Expense", icon: Droplets },
];

function Dashboard() {
  const [activeId, setActiveId] = useState(vehicles[0].id);
  const vehicle = vehicles.find((v) => v.id === activeId)!;
  const dueNow = maintenance.filter((m) => m.bucket === "due");
  const upcoming = maintenance.filter((m) => m.bucket === "soon" || m.bucket === "upcoming");

  return (
    <AppShell title={`Hi, ${user.name.split(" ")[0]}`} subtitle="Here's how your car is doing today">
      <div className="space-y-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {vehicles.map((v) => (
            <button
              key={v.id}
              onClick={() => setActiveId(v.id)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                v.id === activeId
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-surface text-muted-foreground hover:text-foreground",
              )}
            >
              {v.year} {v.make} {v.model}
            </button>
          ))}
          <Link
            to="/my-car"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-dashed border-border text-muted-foreground"
            aria-label="Add vehicle"
          >
            <Plus className="size-4" />
          </Link>
        </div>

        <section className="gradient-hero rounded-3xl border border-border p-5 shadow-elevated sm:p-6">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">Vehicle health</p>
              <p className="mt-1 text-5xl font-semibold tracking-tight">
                {vehicle.healthScore}
                <span className="text-xl text-muted-foreground">/100</span>
              </p>
              <div className="mt-3">
                <StatusBadge status={vehicle.status} />
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Current mileage</p>
              <p className="text-lg font-semibold">{km(vehicle.mileage)}</p>
              <p className="mt-2 text-xs text-muted-foreground">{vehicle.plate}</p>
            </div>
          </div>
          <div className="mt-5">
            <Meter value={vehicle.healthScore} status={vehicle.status} />
            <p className="mt-3 text-sm text-muted-foreground">
              Next up: <span className="text-foreground">{dueNow[0]?.type ?? upcoming[0]?.type}</span> ·
              due in 3 days / {km(320)} of driving
            </p>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quickActions.map((a) => (
            <button
              key={a.label}
              onClick={() => toast.success(`${a.label} — coming up next`, { description: "Connect a backend to save real entries." })}
              className="flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card p-3 text-xs font-medium transition-colors hover:bg-accent"
            >
              <a.icon className="size-5 text-primary" />
              {a.label}
            </button>
          ))}
        </div>

        <Panel
          title="Due now"
          action={
            <Link to="/my-car" className="text-xs font-medium text-primary">
              View all
            </Link>
          }
        >
          <ul className="space-y-3">
            {dueNow.map((m) => (
              <li key={m.id} className="rounded-xl border border-destructive/30 bg-destructive/10 p-3">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{m.type}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {m.dueDate} · at {km(m.dueMileage)}
                    </p>
                  </div>
                  <StatusBadge status="overdue" label="Overdue" />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" asChild>
                    <Link to="/services">Book service</Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => toast.success("Marked as completed")}
                  >
                    Mark done
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => toast("Reminder snoozed for 7 days")}>
                    Remind later
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="grid gap-4 md:grid-cols-2">
          <Panel title="Upcoming maintenance">
            <ul className="divide-y divide-border">
              {upcoming.map((m) => (
                <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{m.type}</p>
                    <p className="truncate text-xs text-muted-foreground">{m.note}</p>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    <p>{m.dueDate}</p>
                    <p>{km(m.dueMileage)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Recent activity">
            <ul className="space-y-3">
              {recentActivity.map((a) => (
                <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm">{a.label}</p>
                    <p className="truncate text-xs text-muted-foreground">{a.detail}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{a.when}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatTile label="Status" value={statusLabel[vehicle.status]} hint="Based on recorded data" />
          <StatTile label="Avg. consumption" value="9.4 L/100km" hint="Last 5 fill-ups" />
          <StatTile label="Cost / km" value="₦121" hint="Rolling 6 months" />
        </div>
      </div>
    </AppShell>
  );
}
