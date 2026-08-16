import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarPlus, Car, Droplets, Fuel, Wrench } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  DashboardSkeleton,
  EmptyState,
  Meter,
  Panel,
  StatTile,
  StatusBadge,
  VerificationBadge,
} from "@/components/autocare/ui";
import { VehicleSelector } from "@/components/autocare/VehicleSelector";
import { HealthScoreDialog } from "@/components/autocare/HealthScoreDialog";
import { BookingFlow, type BookingFlowPreset } from "@/components/autocare/BookingFlow";
import {
  AddExpenseDialog,
  AddFuelDialog,
  AddRecordDialog,
  AddVehicleDialog,
} from "@/components/autocare/QuickForms";
import { Button } from "@/components/ui/button";
import { useAutoCare, bucketOf } from "@/lib/autocare-store";
import { greetingName, useAuth } from "@/lib/auth";
import { formatDate, km, naira, relativeDay, statusLabel, vehicleLabel } from "@/lib/autocare-data";

export const Route = createFileRoute("/_authenticated/dashboard")({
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
        content:
          "Track your car's health score, maintenance schedule, fuel, expenses and service bookings in one dashboard.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { hydrated, loadError, retryLoad, vehicle, health, maintenance, records, activity } =
    useAutoCare();
  const { profile, user: authUser } = useAuth();
  const greeting = greetingName(profile, authUser);
  const [preset, setPreset] = useState<BookingFlowPreset | undefined>();
  const [booking, setBooking] = useState(false);
  const [scoreOpen, setScoreOpen] = useState(false);
  const [fuelOpen, setFuelOpen] = useState(false);
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordPreset, setRecordPreset] = useState<
    { type?: string; maintenanceId?: string } | undefined
  >();
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [vehicleOpen, setVehicleOpen] = useState(false);

  if (!hydrated) {
    return (
      <AppShell title="Dashboard" subtitle="Loading your garage…">
        <DashboardSkeleton />
      </AppShell>
    );
  }

  if (loadError) {
    return (
      <AppShell title="Dashboard" subtitle="Couldn't load your garage">
        <EmptyState
          icon={<Car className="mx-auto size-6" />}
          title="We couldn't load your garage."
          body="Check your connection and try again. Your saved data is safe."
          actionLabel="Try again"
          onAction={retryLoad}
        />
      </AppShell>
    );
  }

  if (!vehicle || !health) {
    return (
      <AppShell title={`Hi, ${greeting} 👋`} subtitle="Add a vehicle to get started">
        <EmptyState
          icon={<Car className="mx-auto size-6" />}
          title="Your garage is empty."
          body="Add your first vehicle to start tracking maintenance, service history, and vehicle health."
          actionLabel="Add Your First Vehicle"
          onAction={() => setVehicleOpen(true)}
        />
        <AddVehicleDialog open={vehicleOpen} onOpenChange={setVehicleOpen} />
      </AppShell>
    );
  }

  const dueNow = maintenance.filter((m) => bucketOf(m, vehicle.mileage) === "due");
  const upcoming = maintenance.filter((m) => bucketOf(m, vehicle.mileage) !== "due");
  const next = dueNow[0] ?? upcoming[0];

  const openBooking = (p?: BookingFlowPreset) => {
    setPreset(p);
    setBooking(true);
  };

  const openRecord = (p?: { type?: string; maintenanceId?: string }) => {
    setRecordPreset(p);
    setRecordOpen(true);
  };

  const quickActions = [
    { label: "Book Service", icon: CalendarPlus, run: () => openBooking() },
    { label: "Log Fuel", icon: Fuel, run: () => setFuelOpen(true) },
    { label: "Add Service", icon: Wrench, run: () => openRecord() },
    { label: "Add Expense", icon: Droplets, run: () => setExpenseOpen(true) },
  ];

  return (
    <AppShell title={`Hi, ${greeting} 👋`} subtitle={`${vehicleLabel(vehicle)} · ${vehicle.plate}`}>
      <div className="space-y-4">
        <VehicleSelector />

        <button
          onClick={() => setScoreOpen(true)}
          className="gradient-hero block w-full rounded-3xl border border-border p-5 text-left shadow-elevated sm:p-6"
        >
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                Vehicle health
              </p>
              <p className="mt-1 text-5xl font-semibold tracking-tight">
                {health.score}
                <span className="text-xl text-muted-foreground">/100</span>
              </p>
              <div className="mt-3">
                <StatusBadge status={health.status} />
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Current mileage</p>
              <p className="text-lg font-semibold">{km(vehicle.mileage)}</p>
              <p className="mt-2 text-xs text-muted-foreground">{vehicle.plate}</p>
            </div>
          </div>
          <div className="mt-5">
            <Meter value={health.score} status={health.status} />
            <p className="mt-3 text-sm text-muted-foreground">
              {next ? (
                <>
                  Next up: <span className="text-foreground">{next.type}</span> · due{" "}
                  {formatDate(next.dueDate)} at {km(next.dueMileage)}
                </>
              ) : (
                "No maintenance scheduled — you're all caught up."
              )}
            </p>
            <p className="mt-1 text-xs text-primary">
              Tap to see why you're rated {health.score}/100
            </p>
          </div>
        </button>

        <Link
          to="/passport/vehicle/$vehicleId"
          params={{ vehicleId: vehicle.id }}
          className="flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-medium text-primary"
        >
          <span>Digital Vehicle Passport — full service history, exportable & shareable</span>
          <span aria-hidden>→</span>
        </Link>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quickActions.map((a) => (
            <button
              key={a.label}
              onClick={a.run}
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
          {dueNow.length === 0 ? (
            <EmptyState
              title="Nothing overdue"
              body="Every scheduled service for this vehicle is up to date."
            />
          ) : (
            <ul className="space-y-3">
              {dueNow.map((m) => (
                <li
                  key={m.id}
                  className="rounded-xl border border-destructive/30 bg-destructive/10 p-3"
                >
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{m.type}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {formatDate(m.dueDate)} · at {km(m.dueMileage)}
                      </p>
                    </div>
                    <StatusBadge status="overdue" label="Overdue" />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() =>
                        openBooking({ service: serviceFor(m.type), maintenanceId: m.id })
                      }
                    >
                      Book service
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openRecord({ type: m.type, maintenanceId: m.id })}
                    >
                      I did this myself
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="grid gap-4 md:grid-cols-2">
          <Panel title="Upcoming maintenance">
            {upcoming.length === 0 ? (
              <EmptyState
                title="No maintenance scheduled"
                body="Add a service record or book through AutoCare to build this vehicle's schedule."
                actionLabel="Add Service Record"
                onAction={() => openRecord()}
              />
            ) : (
              <ul className="divide-y divide-border">
                {upcoming.map((m) => (
                  <li
                    key={m.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{m.type}</p>
                      <p className="truncate text-xs text-muted-foreground">{m.note}</p>
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                      <p>{formatDate(m.dueDate)}</p>
                      <p>{km(m.dueMileage)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Recent activity">
            {activity.length === 0 ? (
              <EmptyState
                title="No activity yet"
                body="Fuel logs, bookings and services appear here."
              />
            ) : (
              <ul className="space-y-3">
                {activity.slice(0, 6).map((a) => (
                  <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm">{a.label}</p>
                      <p className="truncate text-xs text-muted-foreground">{a.detail}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {relativeDay(a.date)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel title="Latest service record">
          {records.length === 0 ? (
            <EmptyState
              title="No service records yet."
              body="Your completed AutoCare services and manually added records will appear here."
              actionLabel="Add Service Record"
              onAction={() => openRecord()}
            />
          ) : (
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{records[0].type}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {formatDate(records[0].date)} · {records[0].workshop ?? "—"} ·{" "}
                  {records[0].cost ? naira(records[0].cost) : "—"}
                </p>
              </div>
              <VerificationBadge verification={records[0].verification} />
            </div>
          )}
        </Panel>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatTile
            label="Status"
            value={statusLabel[health.status]}
            hint="Based on recorded data"
          />
          <StatTile
            label="Verified records"
            value={`${records.filter((r) => r.verification === "verified").length}`}
            hint="Confirmed by a workshop"
          />
          <StatTile
            label="Open items"
            value={`${maintenance.length}`}
            hint="Scheduled maintenance"
          />
        </div>
      </div>

      <HealthScoreDialog
        open={scoreOpen}
        onOpenChange={setScoreOpen}
        health={health}
        vehicleName={vehicleLabel(vehicle)}
      />
      <BookingFlow open={booking} onOpenChange={setBooking} preset={preset} />
      <AddFuelDialog open={fuelOpen} onOpenChange={setFuelOpen} />
      <AddRecordDialog open={recordOpen} onOpenChange={setRecordOpen} preset={recordPreset} />
      <AddExpenseDialog open={expenseOpen} onOpenChange={setExpenseOpen} />
    </AppShell>
  );
}

/** Maps a maintenance item to the closest marketplace service category. */
export function serviceFor(type: string) {
  const t = type.toLowerCase();
  if (t.includes("tyre") || t.includes("alignment")) return "Tyre service";
  if (t.includes("brake")) return "Brake inspection";
  if (t.includes("oil")) return "Oil change";
  if (t.includes("battery")) return "Battery service";
  if (t.includes("ac") || t.includes("cabin")) return "AC repair";
  return "General maintenance";
}
